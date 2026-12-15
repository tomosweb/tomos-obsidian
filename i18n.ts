export type UiLanguage = "ja" | "en";
export type MessageValue = string | { one: string; other: string };

export const LANGUAGE_OPTIONS: Record<UiLanguage, string> = { ja: "日本語", en: "English" };

export function browserLanguage(): UiLanguage {
  const languages = typeof navigator === "undefined" ? [] : [...(navigator.languages ?? []), navigator.language];
  return languages.some((language) => /^en(?:-|$)/i.test(language)) ? "en" : "ja";
}

const messages: Record<UiLanguage, Record<string, MessageValue>> = {
  ja: {
    "command.create": "Tomos記事を新規作成", "command.guide": "Tomos用Markdownの書き方を開く", "command.send": "Tomosへ送信",
    "notice.articleCreated": "Tomos記事を作成しました。", "notice.articleCreateFailed": "Tomos: 記事を作成できませんでした。",
    "error.invalidUrl": "Tomos URLはhttps://で始まるURLを設定してください。", "error.tokenMissing": "投稿用トークンが未設定です。",
    "error.badUrl": "Tomos URLが正しくありません。", "notice.connectionSuccess": "Tomos接続テストに成功しました。",
    "error.authentication": "認証に失敗しました。", "error.connectionTest": "接続テストに失敗しました。",
    "error.checkUrl": "Tomos URLを確認してください。", "error.openMarkdown": "Markdownファイルを開いてください。",
    "error.imagePreparation": "画像の送信準備情報を受け取れませんでした。", "error.sendMarkdown": "Markdownを送信できませんでした。",
    "error.githubConnectSettings": "設定でGitHubに接続してください。", "error.frontMatter": "Front Matterを確認してください。",
    "notice.githubDraft": "GitHubへ下書きを送信しました。", "notice.githubPublished": "GitHubへ投稿しました。公開サイトへの反映には少し時間がかかります。",
    "error.githubPublish": "GitHubへ投稿できませんでした。", "error.imageNotFound": "画像「{name}」がVault内に見つかりません。",
    "error.imageLimit": { one: "画像は{count}点まで送信できます。", other: "画像は{count}点まで送信できます。" },
    "error.unsupportedImage": "画像「{name}」の形式には対応していません。", "error.emptyImage": "画像「{name}」が空です。",
    "error.imageSize": "画像「{name}」は10MB以下にしてください。",
    "notice.sentCheckResult": "Tomosへ送信しました。公開結果はTomos側で確認してください。",
    "notice.sent": "Tomosへ送信しました。", "error.statusAuthentication": "公開結果の確認時に認証に失敗しました。",
    "notice.publishedBluesky": "Tomosへ公開し、Blueskyにも投稿しました。",
    "notice.publishedNoSocial": "Tomosへ公開しました。Blueskyには投稿していません。{message}",
    "notice.publishedNoReshare": "Tomosへ公開しました。Blueskyには再投稿していません。{message}",
    "notice.published": "Tomosへ公開しました。", "error.alreadyPublished": "同じ内容の記事はすでに公開済みです。",
    "notice.draftSent": "Tomosへ下書きとして送信しました。", "notice.statusMessage": "Tomosへ送信しました。{message}",
    "error.statusUnknown": "公開結果を確認できませんでした。", "error.githubAuth": "認証に失敗しました。",
    "error.duplicateInbox": "同名ファイルが受信箱にあります。", "error.payloadTooLarge": "Markdownまたは画像のサイズが大きすぎます。",
    "setting.uiLanguage": "管理画面の言語", "setting.target": "投稿先", "option.core": "Tomos", "option.github": "GitHub版Tomos",
    "setting.githubConnection": "GitHub接続", "setting.disconnected": "未接続", "button.githubConnect": "GitHubに接続",
    "button.disconnect": "切断", "setting.tomosUrl": "Tomos URL", "setting.urlExample": "例: https://tomoswords.org/dev/",
    "setting.token": "投稿用トークン", "setting.tokenDescription": "Tomos Postのセキュリティ画面で発行した専用トークンです。",
    "setting.articleFolder": "Tomos記事の作成フォルダ", "setting.articleFolderDescription": "Vault内の既存フォルダを指定します。空欄または存在しない場合はVaultルートへ保存します。フォルダは自動作成しません。",
    "setting.folderExample": "例: Tomos", "setting.connectionTest": "Tomos接続テスト", "button.connectionTest": "接続テスト",
    "setting.markdownGuide": "Tomos用Markdown", "setting.markdownGuideDescription": "Front MatterやTomosで使えるMarkdown記法を公式ガイドで確認できます。",
    "button.guide": "書き方を見る", "error.githubDisconnected": "GitHubに接続してください。",
  },
  en: {
    "command.create": "Create a Tomos article", "command.guide": "Open the Tomos Markdown guide", "command.send": "Send to Tomos",
    "notice.articleCreated": "Tomos article created.", "notice.articleCreateFailed": "Tomos: Could not create the article.",
    "error.invalidUrl": "Enter a Tomos URL that starts with https://.", "error.tokenMissing": "The publishing token is missing.",
    "error.badUrl": "The Tomos URL is invalid.", "notice.connectionSuccess": "Tomos connection test succeeded.",
    "error.authentication": "Authentication failed.", "error.connectionTest": "Connection test failed.",
    "error.checkUrl": "Check the Tomos URL.", "error.openMarkdown": "Open a Markdown file.",
    "error.imagePreparation": "Could not receive image upload details.", "error.sendMarkdown": "Could not send the Markdown file.",
    "error.githubConnectSettings": "Connect to GitHub in Settings.", "error.frontMatter": "Check the front matter.",
    "notice.githubDraft": "Draft sent to GitHub.", "notice.githubPublished": "Sent to GitHub. It may take a little while to appear on the public site.",
    "error.githubPublish": "Could not publish to GitHub.", "error.imageNotFound": "Image “{name}” was not found in the vault.",
    "error.imageLimit": { one: "You can send up to {count} image.", other: "You can send up to {count} images." },
    "error.unsupportedImage": "The format of image “{name}” is not supported.", "error.emptyImage": "Image “{name}” is empty.",
    "error.imageSize": "Image “{name}” must be 10 MB or smaller.",
    "notice.sentCheckResult": "Sent to Tomos. Check the publication status in Tomos.",
    "notice.sent": "Sent to Tomos.", "error.statusAuthentication": "Authentication failed while checking the publication status.",
    "notice.publishedBluesky": "Published to Tomos and posted to Bluesky.",
    "notice.publishedNoSocial": "Published to Tomos. Not posted to Bluesky. {message}",
    "notice.publishedNoReshare": "Published to Tomos. Not reposted to Bluesky. {message}",
    "notice.published": "Published to Tomos.", "error.alreadyPublished": "An article with the same content has already been published.",
    "notice.draftSent": "Draft sent to Tomos.", "notice.statusMessage": "Sent to Tomos. {message}",
    "error.statusUnknown": "Could not confirm the publication status.", "error.githubAuth": "Authentication failed.",
    "error.duplicateInbox": "A file with the same name is already in the inbox.", "error.payloadTooLarge": "The Markdown or image files are too large.",
    "setting.uiLanguage": "Interface language", "setting.target": "Publish to", "option.core": "Tomos", "option.github": "Tomos for GitHub",
    "setting.githubConnection": "GitHub connection", "setting.disconnected": "Not connected", "button.githubConnect": "Connect to GitHub",
    "button.disconnect": "Disconnect", "setting.tomosUrl": "Tomos URL", "setting.urlExample": "Example: https://tomoswords.org/dev/",
    "setting.token": "Publishing token", "setting.tokenDescription": "A dedicated token issued from the Tomos Post security settings.",
    "setting.articleFolder": "New article folder", "setting.articleFolderDescription": "Choose an existing folder in the vault. Articles are saved at the vault root if this is empty or the folder does not exist. Folders are not created automatically.",
    "setting.folderExample": "Example: Tomos", "setting.connectionTest": "Tomos connection test", "button.connectionTest": "Test connection",
    "setting.markdownGuide": "Tomos Markdown", "setting.markdownGuideDescription": "Read the official guide to front matter and Markdown syntax supported by Tomos.",
    "button.guide": "Open guide", "error.githubDisconnected": "Connect to GitHub.",
  },
};

export function translate(key: string, language: string, variables: Record<string, string | number> = {}): string {
  const locale: UiLanguage = /^en(?:-|$)/i.test(language) ? "en" : "ja";
  const english = messages.en[key];
  const value = messages[locale][key] ?? english;
  if (!value) return key;
  let message: string;
  if (typeof value === "string") message = value;
  else {
    const count = Number(variables.count ?? 0);
    const category = new Intl.PluralRules(locale).select(count) === "one" ? "one" : "other";
    message = value[category];
  }
  return message.replace(/\{([a-zA-Z0-9_]+)\}/g, (_match, name: string) => String(variables[name] ?? ""));
}
