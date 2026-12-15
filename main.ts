import { App, Notice, Plugin, PluginSettingTab, RequestUrlResponse, Setting, TFile, parseYaml, normalizePath, requestUrl } from "obsidian";

import { GithubConnection, GithubPublication, GithubConnector, publishGithub, githubScope } from "./github";
import { optimizeImage } from "./imageOptimization";
import { browserLanguage, LANGUAGE_OPTIONS, translate } from "./i18n";

interface TomosPublisherSettings {
  target: "core" | "github";
  github: GithubConnection | null;
  githubPublications: Record<string, GithubPublication>;
  tomosUrl: string;
  token: string;
  articleFolder: string;
  uiLanguage: string;
}

interface PreparedImage {
  name: string;
  data: ArrayBuffer;
  mimeType: string;
}

interface PreparedPost {
  content: string;
  images: PreparedImage[];
}

interface PublisherStatusPayload {
  state: string;
  message: string;
  articleUrl: string;
  social: Record<string, unknown> | null;
}

const DEFAULT_SETTINGS: TomosPublisherSettings = {
  target: "core",
  github: null,
  githubPublications: {},
  tomosUrl: "",
  token: "",
  articleFolder: "",
  uiLanguage: "ja",
};

const TOMOS_MARKDOWN_GUIDE_URL = "https://tomoswords.org/docs/markdown/";
const MAX_IMAGE_COUNT = 5;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const IMAGE_CHUNK_BYTES = 512 * 1024;
const IMAGE_EXTENSIONS: Record<string, { extension: string; mimeType: string }> = {
  jpg: { extension: "jpg", mimeType: "image/jpeg" },
  jpeg: { extension: "jpg", mimeType: "image/jpeg" },
  png: { extension: "png", mimeType: "image/png" },
  gif: { extension: "gif", mimeType: "image/gif" },
  webp: { extension: "webp", mimeType: "image/webp" },
};

const TOMOS_ARTICLE_TEMPLATE = `---
title: 記事のタイトル
# 公開先フォルダーを指定します。例: diary / blog
folder: diary
# 投稿日を指定する場合はYYYY-MM-DD形式。空欄なら初回公開日に自動補完されます
date:
# BlueskyカードなどのOGP画像を指定する場合は、Vault内画像または公開画像URLを指定します
image:
draft: false
tags:
  - 日記
  - Tomos
# SNSへ告知する場合だけ指定します。Blueskyへ投稿する場合は次の行に「  - bluesky」を追加します
social:
# SNS投稿文を自分で指定する場合だけ social_text を追加します。未指定ならTomosが自動生成します
---

# 記事のタイトル

ここに本文を書きます。

## 見出し

段落を書きます。

- 箇条書き
- 箇条書き

[リンクの文字](https://example.com/)

Obsidianに保存した画像は、通常の画像記法または ![[image.jpg]] で貼り付けてTomosへ送信できます。

[[別の記事]]
`;

const TOMOS_ARTICLE_TEMPLATE_EN = `---
title: Article title
# Choose a destination folder, for example: diary / blog
folder: diary
# Use YYYY-MM-DD. Leave blank to use the first publication date.
date:
# Set an image from your vault or a public URL for Bluesky cards and other OGP previews.
image:
draft: false
tags:
  - diary
  - Tomos
# Add this only when announcing on social media. Add "  - bluesky" on the next line to post to Bluesky.
social:
# Add social_text to provide your own post text. Tomos generates it automatically when omitted.
---

# Article title

Write your article here.

## Heading

Write a paragraph.

- List item
- List item

[Link text](https://example.com/)

Vault images can be added using Markdown image syntax or ![[image.jpg]] and will be sent to Tomos.

[[Another article]]
`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export default class TomosPublisherPlugin extends Plugin {
  settings: TomosPublisherSettings = DEFAULT_SETTINGS;
  private sendingFiles = new Set<string>();
  private githubSending = false;
  githubConnector!: GithubConnector;
  private settingTab: TomosPublisherSettingTab | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();
    this.githubConnector = new GithubConnector(this.app, async (connection) => {
      this.settings.github = connection;
      this.settings.target = "github";
      await this.saveSettings();
      this.settingTab?.display();
    }, (key, variables = {}) => this.t(key, variables));
    this.registerObsidianProtocolHandler("tomos-publisher-github-connect", (params) => {
      void this.githubConnector.receive(params.code, params.state);
    });
    this.registerEvent(this.app.vault.on("rename", (file, oldPath) => {
      for (const key of Object.keys(this.settings.githubPublications)) {
        const separator = key.indexOf("\n");
        const storedPath = key.slice(separator + 1);
        if (storedPath === oldPath || storedPath.startsWith(oldPath + "/")) {
          const newKey = key.slice(0, separator + 1) + file.path + storedPath.slice(oldPath.length);
          this.settings.githubPublications[newKey] = this.settings.githubPublications[key];
          delete this.settings.githubPublications[key];
        }
      }
      void this.saveSettings();
    }));

    this.addCommand({
      id: "create-tomos-article",
      name: this.t("command.create"),
      callback: async () => {
        await this.createTomosArticle();
      }
    });

    this.addCommand({
      id: "open-tomos-markdown-guide",
      name: this.t("command.guide"),
      callback: () => {
        this.openMarkdownGuide();
      }
    });

    this.addCommand({
      id: "upload-current-markdown-to-tomos",
      name: this.t("command.send"),
      callback: async () => {
        await this.sendCurrentFileToTomos();
      }
    });

    this.addRibbonIcon("send", this.t("command.send"), async () => {
      await this.sendCurrentFileToTomos();
    });

    this.settingTab = new TomosPublisherSettingTab(this.app, this);
    this.addSettingTab(this.settingTab);
  }

  t(key: string, variables: Record<string, string | number> = {}): string { return translate(key, this.settings.uiLanguage, variables); }

  onunload(): void { this.githubConnector?.cancel(); }

  private async createTomosArticle(): Promise<void> {
    const path = this.findAvailableArticlePath(this.articleFolderPath());

    try {
      const template = this.settings.uiLanguage === "en" ? TOMOS_ARTICLE_TEMPLATE_EN : TOMOS_ARTICLE_TEMPLATE;
      const file = await this.app.vault.create(path, template);
      await this.app.workspace.getLeaf(false).openFile(file);
      new Notice(this.t("notice.articleCreated"));
    } catch {
      new Notice(`Tomos: ${this.t("notice.articleCreateFailed")}`);
    }
  }

  private articleFolderPath(): string {
    let configured = this.settings.articleFolder.trim().replace(/^\/+|\/+$/g, "");
    if (configured === "") return "";

    configured = normalizePath(configured);
    const target = this.app.vault.getAbstractFileByPath(configured);
    return target && "children" in target ? configured : "";
  }

  private findAvailableArticlePath(folderPath: string): string {
    const baseName = this.settings.uiLanguage === "en" ? "Tomos Article" : "Tomos記事";
    let suffix = 0;

    while (true) {
      const fileName = suffix === 0 ? `${baseName}.md` : `${baseName} ${suffix}.md`;
      const candidate = normalizePath(folderPath ? `${folderPath}/${fileName}` : fileName);
      if (!this.app.vault.getAbstractFileByPath(candidate)) return candidate;
      suffix += 1;
    }
  }

  openMarkdownGuide(): void {
    window.open(TOMOS_MARKDOWN_GUIDE_URL, "_blank");
  }

  private validateSettings(): string | null {
    const tomosUrl = this.settings.tomosUrl.trim();
    if (!/^https:\/\/[^\s]+$/i.test(tomosUrl)) return this.t("error.invalidUrl");
    if (this.settings.token.trim() === "") return this.t("error.tokenMissing");
    try {
      const url = new URL(tomosUrl);
      if (url.username || url.password || url.hash) return this.t("error.badUrl");
    } catch {
      return this.t("error.badUrl");
    }
    return null;
  }

  async testConnection(): Promise<void> {
    if (this.settings.target === "github") {
      await this.githubConnector.test(this.settings.github);
      return;
    }
    const invalid = this.validateSettings();
    if (invalid) {
      new Notice(`Tomos: ${invalid}`);
      return;
    }

    try {
      const response = await requestUrl({
        url: this.apiUrl(),
        method: "GET",
        headers: { "X-Tomos-Token": this.settings.token.trim() },
        throw: false,
      });
      if (response.status === 200) {
        new Notice(this.t("notice.connectionSuccess"));
      } else if (response.status === 401) {
        new Notice(`Tomos: ${this.t("error.authentication")}`);
      } else {
        new Notice(`Tomos: ${this.t("error.connectionTest")}`);
      }
    } catch {
      new Notice(`Tomos: ${this.t("error.checkUrl")}`);
    }
  }

  private async sendCurrentFileToTomos(): Promise<void> {
    if (this.settings.target === "github") {
      await this.sendCurrentFileToGithub();
      return;
    }
    const invalid = this.validateSettings();
    if (invalid) {
      new Notice(`Tomos: ${invalid}`);
      return;
    }

    const file = this.app.workspace.getActiveFile();
    if (!(file instanceof TFile) || file.extension.toLowerCase() !== "md") {
      new Notice(`Tomos: ${this.t("error.openMarkdown")}`);
      return;
    }

    const fileKey = file.path;
    if (this.sendingFiles.has(fileKey)) return;
    this.sendingFiles.add(fileKey);

    let uploadId = "";
    const requestId = this.createRequestId();
    try {
      const content = await this.app.vault.read(file);
      const prepared = await this.preparePost(content.replace(/\r\n/g, "\n"), file);

      if (prepared.images.length === 0) {
        const response = await this.postJson({
          request_id: requestId,
          filename: file.name,
          content: prepared.content,
        });
        if (response.status < 200 || response.status >= 300) {
          this.showSendResult(response.status, this.responseMessage(response));
          return;
        }
        await this.showPublishResult(requestId);
        return;
      }

      const start = await this.postJson({
        action: "start",
        request_id: requestId,
        filename: file.name,
        content: prepared.content,
        images: prepared.images.map((image) => image.name),
      });
      if (start.status < 200 || start.status >= 300) {
        this.showSendResult(start.status, this.responseMessage(start));
        return;
      }
      const startJson: unknown = start.json;
      uploadId = isRecord(startJson) && typeof startJson.upload_id === "string" ? startJson.upload_id : "";
      if (uploadId === "") {
        throw new Error(this.t("error.imagePreparation"));
      }

      for (const image of prepared.images) {
        const sent = await this.sendImage(uploadId, image);
        if (!sent) return;
      }

      const finalize = await this.postJson({ action: "finalize", upload_id: uploadId });
      if (finalize.status < 200 || finalize.status >= 300) {
        await this.cancelImageUpload(uploadId);
        this.showSendResult(finalize.status, this.responseMessage(finalize));
        return;
      }
      uploadId = "";
      await this.showPublishResult(requestId);
    } catch (error: unknown) {
      if (uploadId !== "") await this.cancelImageUpload(uploadId);
      const message = error instanceof Error ? error.message : this.t("error.sendMarkdown");
      new Notice(`Tomos: ${message}`);
    } finally {
      this.sendingFiles.delete(fileKey);
    }
  }

  private async sendCurrentFileToGithub(): Promise<void> {
    const connection = this.settings.github;
    if (!connection) { new Notice(`Tomos: ${this.t("error.githubConnectSettings")}`); return; }
    const file = this.app.workspace.getActiveFile();
    if (!(file instanceof TFile) || file.extension.toLowerCase() !== "md") {
      new Notice(`Tomos: ${this.t("error.openMarkdown")}`); return;
    }
    if (this.githubSending || this.sendingFiles.has(file.path)) return;
    this.githubSending = true;
    const originalPath = file.path;
    try {
      const content = await this.app.vault.read(file);
      const front = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(content);
      const metadata: unknown = front ? parseYaml(front[1]) : {};
      if (metadata !== null && !isRecord(metadata)) throw new Error(this.t("error.frontMatter"));
      const folder = isRecord(metadata) && typeof metadata.folder === "string" ? metadata.folder.trim() : "";
      const draft = isRecord(metadata) && metadata.draft === true;
      const prepared = await this.preparePost(content.replace(/\r
/g, "
"), file);
      const key = githubScope(connection) + "
" + originalPath;
      const result = await publishGithub(connection, file.name, folder, draft, prepared,
        this.settings.githubPublications[key], (key, variables = {}) => this.t(key, variables));
      // A Vault rename during upload still belongs to the same source file.
      const currentKey = githubScope(connection) + "
" + file.path;
      delete this.settings.githubPublications[key];
      this.settings.githubPublications[currentKey] = result;
      await this.saveSettings();
      new Notice(draft ? this.t("notice.githubDraft") : this.t("notice.githubPublished"));
    } catch (error: unknown) {
      new Notice(`Tomos: ${error instanceof Error ? error.message : this.t("error.githubPublish")}`);
    } finally {
      this.githubSending = false;
    }
  }

  private async sendImage(uploadId: string, image: PreparedImage): Promise<boolean> {
    const chunkCount = Math.ceil(image.data.byteLength / IMAGE_CHUNK_BYTES);
    for (let chunkIndex = 0; chunkIndex < chunkCount; chunkIndex += 1) {
      const start = chunkIndex * IMAGE_CHUNK_BYTES;
      const end = Math.min(start + IMAGE_CHUNK_BYTES, image.data.byteLength);
      const response = await requestUrl({
        url: this.apiUrl(),
        method: "POST",
        headers: {
          "Content-Type": "application/octet-stream",
          "X-Tomos-Token": this.settings.token.trim(),
          "X-Tomos-Action": "image",
          "X-Tomos-Upload-Id": uploadId,
          "X-Tomos-Image-Name": image.name,
          "X-Tomos-Image-Type": image.mimeType,
          "X-Tomos-Chunk-Index": String(chunkIndex),
          "X-Tomos-Chunk-Count": String(chunkCount),
          "X-Tomos-Total-Size": String(image.data.byteLength),
        },
        body: image.data.slice(start, end),
        throw: false,
      });
      if (response.status < 200 || response.status >= 300) {
        await this.cancelImageUpload(uploadId);
        this.showSendResult(response.status, this.responseMessage(response));
        return false;
      }
    }
    return true;
  }

  private async preparePost(content: string, sourceFile: TFile): Promise<PreparedPost> {
    const replacements: Array<{ start: number; end: number; text: string }> = [];
    const images = new Map<string, PreparedImage>();
    const occupied: Array<{ start: number; end: number }> = [];

    const frontMatterEnd = content.startsWith("---\n") ? content.indexOf("\n---", 4) : -1;
    if (frontMatterEnd > 0) {
      const frontMatter = content.slice(4, frontMatterEnd);
      const imageMatch = /^image:\s*(.+?)\s*$/m.exec(frontMatter);
      if (imageMatch && typeof imageMatch.index === "number") {
        const rawValue = imageMatch[1].trim();
        const unquoted = rawValue.replace(/^(["'])(.*)\1$/, "$2").trim();
        if (
          unquoted !== "" &&
          !/^(?:https?:|data:|#)/i.test(unquoted) &&
          !/^images\/tms-[a-f0-9]{16}\.(?:jpg|jpeg|png|gif|webp)$/i.test(unquoted)
        ) {
          const imageFile = this.resolveLocalImage(unquoted, sourceFile);
          if (!imageFile) {
            throw new Error(this.t("error.imageNotFound", { name: unquoted }));
          }
          const preparedImage = await this.prepareImage(imageFile);
          images.set(preparedImage.name, preparedImage);
          const lineStart = 4 + imageMatch.index;
          const lineEnd = lineStart + imageMatch[0].length;
          replacements.push({
            start: lineStart,
            end: lineEnd,
            text: `image: images/${preparedImage.name}`,
          });
        }
      }
    }

    const wikiPattern = /!\[\[([^\]
|]+)(?:\|([^\]
]*))?\]\]/g;
    let wikiMatch: RegExpExecArray | null;
    while ((wikiMatch = wikiPattern.exec(content)) !== null) {
      const target = wikiMatch[1].trim();
      const imageFile = this.resolveLocalImage(target, sourceFile);
      if (!imageFile) continue;
      const preparedImage = await this.prepareImage(imageFile);
      images.set(preparedImage.name, preparedImage);
      const alt = (wikiMatch[2] ?? imageFile.basename).trim() || imageFile.basename;
      replacements.push({
        start: wikiMatch.index,
        end: wikiMatch.index + wikiMatch[0].length,
        text: `![${this.escapeAlt(alt)}](images/${preparedImage.name})`,
      });
      occupied.push({ start: wikiMatch.index, end: wikiMatch.index + wikiMatch[0].length });
    }

    const markdownPattern = /!\[([^\]
]*)\]\(([^)
]+)\)/g;
    let markdownMatch: RegExpExecArray | null;
    while ((markdownMatch = markdownPattern.exec(content)) !== null) {
      const start = markdownMatch.index;
      const end = start + markdownMatch[0].length;
      if (occupied.some((range) => start >= range.start && end <= range.end)) continue;

      const rawTarget = markdownMatch[2].trim();
      if (/^(?:https?:|data:|#)/i.test(rawTarget)) continue;
      if (/^images\/tms-[a-f0-9]{16}\.(?:jpg|jpeg|png|gif|webp)$/i.test(rawTarget)) continue;

      const target = this.normalizedMarkdownTarget(rawTarget);
      if (target === "") continue;
      const imageFile = this.resolveLocalImage(target, sourceFile);
      if (!imageFile) {
        throw new Error(this.t("error.imageNotFound", { name: target }));
      }
      const preparedImage = await this.prepareImage(imageFile);
      images.set(preparedImage.name, preparedImage);
      replacements.push({
        start,
        end,
        text: `![${this.escapeAlt(markdownMatch[1])}](images/${preparedImage.name})`,
      });
    }

    if (images.size > MAX_IMAGE_COUNT) {
      throw new Error(this.t("error.imageLimit", { count: MAX_IMAGE_COUNT }));
    }

    let rewritten = content;
    replacements.sort((left, right) => right.start - left.start);
    for (const replacement of replacements) {
      rewritten = rewritten.slice(0, replacement.start) + replacement.text + rewritten.slice(replacement.end);
    }

    return { content: rewritten, images: Array.from(images.values()) };
  }

  private resolveLocalImage(target: string, sourceFile: TFile): TFile | null {
    let linkPath = target.trim();
    if (linkPath.startsWith("<") && linkPath.endsWith(">")) {
      linkPath = linkPath.slice(1, -1).trim();
    }
    try {
      linkPath = decodeURIComponent(linkPath);
    } catch {
      // Keep the original path when it is not valid percent encoding.
    }
    linkPath = linkPath.replace(/^\/+/, "");
    const file = this.app.metadataCache.getFirstLinkpathDest(linkPath, sourceFile.path);
    if (!(file instanceof TFile)) return null;
    return IMAGE_EXTENSIONS[file.extension.toLowerCase()] ? file : null;
  }

  private normalizedMarkdownTarget(rawTarget: string): string {
    const angleMatch = rawTarget.match(/^<([^>]+)>/);
    if (angleMatch) return angleMatch[1].trim();
    const titleMatch = rawTarget.match(/^(\S+)(?:\s+["'][^"']*["'])?$/);
    return titleMatch ? titleMatch[1].trim() : rawTarget;
  }

  private async prepareImage(file: TFile): Promise<PreparedImage> {
    const format = IMAGE_EXTENSIONS[file.extension.toLowerCase()];
    if (!format) throw new Error(this.t("error.unsupportedImage", { name: file.name }));
    const original = await this.app.vault.readBinary(file);
    if (original.byteLength <= 0) throw new Error(this.t("error.emptyImage", { name: file.name }));
    if (original.byteLength > MAX_IMAGE_BYTES) throw new Error(this.t("error.imageSize", { name: file.name }));
    const data = await optimizeImage(original, format.mimeType);
    const webCrypto: Crypto = globalThis.crypto;
    const digest: ArrayBuffer = await webCrypto.subtle.digest("SHA-256", data);
    const hash = Array.from(new Uint8Array(digest))
      .map((value) => value.toString(16).padStart(2, "0"))
      .join("");
    return {
      name: `tms-${hash.slice(0, 16)}.${format.extension}`,
      data,
      mimeType: format.mimeType,
    };
  }

  private escapeAlt(alt: string): string {
    return alt.replace(/\\/g, "\\\\").replace(/\]/g, "\\]").replace(/\n/g, " ");
  }

  private createRequestId(): string {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    const random = Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
    return `publisher-${Date.now().toString(36)}-${random}`;
  }

  private async showPublishResult(requestId: string): Promise<void> {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      let response: RequestUrlResponse;
      try {
        response = await requestUrl({
          url: this.apiUrl(),
          method: "GET",
          headers: {
            "X-Tomos-Token": this.settings.token.trim(),
            "X-Tomos-Action": "status",
            "X-Tomos-Request-Id": requestId,
          },
          throw: false,
        });
      } catch {
        new Notice(this.t("notice.sentCheckResult"));
        return;
      }

      if (response.status === 200) {
        const status = this.publisherStatus(response);
        if (status === null) {
          new Notice(this.t("notice.sent"));
          return;
        }
        if (status.state === "received" || status.state === "receiving_images") {
          await this.delay(500);
          continue;
        }
        this.showPublisherStatus(status);
        return;
      }

      if (response.status === 404) {
        await this.delay(500);
        continue;
      }

      if (response.status === 401) {
        new Notice(`Tomos: ${this.t("error.statusAuthentication")}`);
        return;
      }

      new Notice(this.t("notice.sentCheckResult"));
      return;
    }

    new Notice(this.t("notice.sentCheckResult"));
  }

  private publisherStatus(response: RequestUrlResponse): PublisherStatusPayload | null {
    const json: unknown = response.json;
    if (!isRecord(json) || typeof json.state !== "string") return null;
    return {
      state: json.state,
      message: typeof json.message === "string" ? json.message : "",
      articleUrl: typeof json.article_url === "string" ? json.article_url : "",
      social: isRecord(json.social) ? json.social : null,
    };
  }

  private localizedServerMessage(message: string, fallbackKey = "error.serverResponse"): string {
    return this.settings.uiLanguage === "en" && /[\u3040-\u30ff\u3400-\u9fff]/.test(message)
      ? this.t(fallbackKey)
      : message;
  }

  private showPublisherStatus(status: PublisherStatusPayload): void {
    if (status.state === "published") {
      const socialStatus = status.social && typeof status.social.status === "string" ? status.social.status : "";
      const socialCode = status.social && typeof status.social.code === "string" ? status.social.code : "";
      const socialMessage = status.social && typeof status.social.message === "string"
        ? this.localizedServerMessage(status.social.message, "notice.blueskyFailed")
        : "";

      if (socialStatus === "success") {
        new Notice(this.t("notice.publishedBluesky"));
        return;
      }
      if (socialStatus === "failed") {
        new Notice(socialMessage === this.t("notice.blueskyFailed") || socialMessage === ""
          ? this.t("notice.blueskyFailed")
          : this.t("notice.publishedNoSocial", { message: socialMessage }));
        return;
      }
      if (socialStatus === "skipped" && socialCode === "already_posted") {
        new Notice(socialMessage === this.t("notice.blueskySkipped") || socialMessage === ""
          ? this.t("notice.blueskySkipped")
          : this.t("notice.publishedNoReshare", { message: socialMessage }));
        return;
      }

      new Notice(this.t("notice.published"));
      return;
    }

    if (status.state === "already_published") {
      new Notice(`Tomos: ${this.t("error.alreadyPublished")}`);
      return;
    }
    if (status.state === "draft") {
      new Notice(this.t("notice.draftSent"));
      return;
    }
    if (status.state === "needs_attention") {
      const message = this.localizedServerMessage(status.message, "notice.statusCheck") || this.t("notice.statusCheck");
      new Notice(message === status.message && message !== "" ? this.t("notice.statusMessage", { message }) : message);
      return;
    }
    if (status.state === "error") {
      new Notice(`Tomos: ${this.localizedServerMessage(status.message, "error.statusUnknown") || this.t("error.statusUnknown")}`);
      return;
    }

    new Notice(this.t("notice.sent"));
  }

  private async delay(milliseconds: number): Promise<void> {
    await new Promise<void>((resolve) => window.setTimeout(resolve, milliseconds));
  }

  private async postJson(payload: Record<string, unknown>): Promise<RequestUrlResponse> {
    return requestUrl({
      url: this.apiUrl(),
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Tomos-Token": this.settings.token.trim(),
      },
      body: JSON.stringify(payload),
      throw: false,
    });
  }

  private async cancelImageUpload(uploadId: string): Promise<void> {
    if (uploadId === "") return;
    try {
      await this.postJson({ action: "cancel", upload_id: uploadId });
    } catch {
      // Pending uploads expire automatically on the Tomos side.
    }
  }

  private responseMessage(response: RequestUrlResponse): string {
    const json: unknown = response.json;
    if (isRecord(json) && typeof json.message === "string" && json.message.trim() !== "") {
      return json.message;
    }
    return "";
  }

  private showSendResult(status: number, serverMessage = ""): void {
    if (this.settings.uiLanguage === "en" && /[\\u3040-\\u30ff\\u3400-\\u9fff]/.test(serverMessage)) serverMessage = "";
    if (status >= 200 && status < 300) {
      new Notice(this.t("notice.sent"));
    } else if (serverMessage !== "") {
      new Notice(`Tomos: ${serverMessage}`);
    } else if (status === 401) {
      new Notice(`Tomos: ${this.t("error.authentication")}`);
    } else if (status === 409) {
      new Notice(`Tomos: ${this.t("error.duplicateInbox")}`);
    } else if (status === 413) {
      new Notice(`Tomos: ${this.t("error.payloadTooLarge")}`);
    } else {
      new Notice(`Tomos: ${this.t("error.sendMarkdown")}`);
    }
  }

  private apiUrl(): string {
    return `${this.settings.tomosUrl.trim().replace(/\/+$/, "")}/post/inbox/api/`;
  }

  async loadSettings(): Promise<void> {
    const saved: unknown = await this.loadData();
    this.settings = {
      target: isRecord(saved) && saved.target === "github" ? "github" : "core",
      github: isRecord(saved) && isRecord(saved.github) && typeof saved.github.grant === "string"
        && isRecord(saved.github.repository) && typeof saved.github.repository.full_name === "string"
        && typeof saved.github.repository.id === "number" && typeof saved.github.repository.branch === "string"
        && typeof saved.github.repository.content_root === "string" ? saved.github as unknown as GithubConnection : null,
      githubPublications: isRecord(saved) && isRecord(saved.githubPublications)
        ? saved.githubPublications as unknown as Record<string, GithubPublication> : {},
      tomosUrl: isRecord(saved) && typeof saved.tomosUrl === "string" ? saved.tomosUrl : DEFAULT_SETTINGS.tomosUrl,
      token: isRecord(saved) && typeof saved.token === "string" ? saved.token : DEFAULT_SETTINGS.token,
      articleFolder: isRecord(saved) && typeof saved.articleFolder === "string" ? saved.articleFolder : DEFAULT_SETTINGS.articleFolder,
      uiLanguage: isRecord(saved) && typeof saved.uiLanguage === "string"
        ? (/^en(?:-|$)/i.test(saved.uiLanguage) ? "en" : "ja")
        : saved == null ? browserLanguage() : "ja",
    };
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }
}

class TomosPublisherSettingTab extends PluginSettingTab {
  constructor(app: App, private plugin: TomosPublisherPlugin) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    new Setting(containerEl).setName(this.plugin.t("setting.uiLanguage")).setDesc(this.plugin.t("setting.uiLanguageDescription")).addDropdown((dropdown) => {
      dropdown.addOption("ja", LANGUAGE_OPTIONS.ja).addOption("en", LANGUAGE_OPTIONS.en)
        .setValue(this.plugin.settings.uiLanguage).onChange(async (value) => {
          this.plugin.settings.uiLanguage = value === "en" ? "en" : "ja";
          await this.plugin.saveSettings(); this.display();
        });
    });
    new Setting(containerEl).setName(this.plugin.t("setting.target")).addDropdown((dropdown) => {
      dropdown.addOption("core", this.plugin.t("option.core")).addOption("github", this.plugin.t("option.github"))
        .setValue(this.plugin.settings.target).onChange(async (value) => {
          this.plugin.settings.target = value === "github" ? "github" : "core";
          await this.plugin.saveSettings(); this.display();
        });
    });
    if (this.plugin.settings.target === "github") {
      new Setting(containerEl).setName(this.plugin.t("setting.githubConnection"))
        .setDesc(this.plugin.settings.github?.repository.full_name ?? this.plugin.t("setting.disconnected"))
        .addButton((button) => button.setButtonText(this.plugin.t("button.githubConnect")).onClick(async () => {
          await this.plugin.githubConnector.start();
        }))
        .addButton((button) => button.setButtonText(this.plugin.t("button.disconnect")).onClick(async () => {
          this.plugin.githubConnector.cancel();
          this.plugin.settings.github = null;
          await this.plugin.saveSettings(); this.display();
        }));
    }
    if (this.plugin.settings.target === "core") {
    new Setting(containerEl)
      .setName("Tomos URL")
      .setDesc(this.plugin.t("setting.urlExample"))
      .addText((text) =>
        text
          .setPlaceholder("https://tomoswords.org/dev/")
          .setValue(this.plugin.settings.tomosUrl)
          .onChange(async (value) => {
            this.plugin.settings.tomosUrl = value.trim();
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName(this.plugin.t("setting.token"))
      .setDesc(this.plugin.t("setting.tokenDescription"))
      .addText((text) => {
        text.inputEl.type = "password";
        text.setValue(this.plugin.settings.token).onChange(async (value) => {
          this.plugin.settings.token = value.trim();
          await this.plugin.saveSettings();
        });
      });

    }

    new Setting(containerEl)
      .setName(this.plugin.t("setting.articleFolder"))
      .setDesc(this.plugin.t("setting.articleFolderDescription"))
      .addText((text) =>
        text
          .setPlaceholder(this.plugin.t("setting.folderExample"))
          .setValue(this.plugin.settings.articleFolder)
          .onChange(async (value) => {
            this.plugin.settings.articleFolder = value.trim();
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName(this.plugin.t("setting.connectionTest"))
      .addButton((button) =>
        button.setButtonText(this.plugin.t("button.connectionTest")).onClick(async () => {
          await this.plugin.testConnection();
        })
      );

    new Setting(containerEl)
      .setName(this.plugin.t("setting.markdownGuide"))
      .setDesc(this.plugin.t("setting.markdownGuideDescription"))
      .addButton((button) =>
        button.setButtonText(this.plugin.t("button.guide")).onClick(() => {
          this.plugin.openMarkdownGuide();
        })
      );
  }
}
