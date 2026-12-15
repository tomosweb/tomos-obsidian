export type UiLanguage = "ja" | "en";
export type MessageValue = string | { one: string; other: string };

export const LANGUAGE_OPTIONS: Record<UiLanguage, string> = { ja: "日本語", en: "English" };

export function browserLanguage(): UiLanguage {
  const languages = typeof navigator === "undefined" ? [] : [...(navigator.languages ?? []), navigator.language];
  return languages.some((language) => /^ja(?:-|$)/i.test(language)) ? "ja" : "en";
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
    "github.branchConflict": "GitHub上のBranchが更新されています。もう一度送信してください。",
    "github.connectionExpired": "GitHub接続が失効しています。設定から再接続してください。",
    "github.requestFailed": "GitHubへの要求を完了できませんでした。",
    "github.invalidPath": "公開先のパスを確認してください。",
    "github.invalidFilename": "記事のファイル名を確認してください。",
    "github.imageLimit": "画像は5点まで送信できます。",
    "github.imageSize": "画像は1点10MB以下にしてください。",
    "github.imageIntegrity": "画像の内容を確認できませんでした。",
    "github.required": "GitHub接続を確認してください。",
    "github.uploadPreparation": "画像の送信準備情報を受け取れませんでした。",
    "github.invalidResult": "投稿結果を確認できませんでした。再送信前にGitHub上の記事を確認してください。",
    "github.connectTitle": "GitHubに接続", "github.connectInstructions": "ブラウザで接続を確認し、「Obsidianに戻る」を押してください。",
    "github.connectionScreen": "接続画面", "github.openBrowser": "ブラウザで開く", "github.connectionCode": "接続コード",
    "github.codeHelp": "戻れない場合は、ブラウザの5分間有効のコードを貼り付けます。", "github.connectWithCode": "コードで接続",
    "github.startFailed": "GitHub接続を開始できませんでした。", "github.restart": "設定からGitHub接続を開始し直してください。",
    "github.detailsMissing": "接続情報を受け取れませんでした。",
    "github.noRepositories": "投稿できるRepositoryがありません。GitHub Appへの許可を確認してください。",
    "github.couldNotConnect": "接続できませんでした。", "github.repositoryTitle": "投稿先Repositoryを選択",
    "github.contentRootHelp": "記事を保存するフォルダー。通常はcontentです。", "github.bindRepository": "このRepositoryに接続",
    "github.repositoryInfoMissing": "投稿先情報を受け取れませんでした。", "github.connected": "GitHub接続が完了しました: {name}",
    "github.repositoryConnectFailed": "Repositoryへ接続できませんでした。", "github.reconnect": "GitHubに再接続してください。",
    "github.testSuccess": "GitHub接続テストに成功しました: {name}", "github.testFailed": "接続を確認できませんでした。",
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
    "github.branchConflict": "The branch has changed on GitHub. Please try sending again.",
    "github.connectionExpired": "The GitHub connection has expired. Reconnect in Settings.",
    "github.requestFailed": "The request to GitHub could not be completed.",
    "github.invalidPath": "Check the destination path.", "github.invalidFilename": "Check the article filename.",
    "github.imageLimit": "You can send up to 5 images.", "github.imageSize": "Each image must be 10 MB or smaller.",
    "github.imageIntegrity": "Could not verify the image contents.", "github.required": "Check the GitHub connection.",
    "github.uploadPreparation": "Could not receive image upload details.",
    "github.invalidResult": "Could not verify the publish result. Check the article on GitHub before sending again.",
    "github.connectTitle": "Connect to GitHub", "github.connectInstructions": "Confirm the connection in your browser, then select “Return to Obsidian.”",
    "github.connectionScreen": "Connection screen", "github.openBrowser": "Open in browser", "github.connectionCode": "Connection code",
    "github.codeHelp": "If you cannot return to Obsidian, paste the code from your browser. It expires in 5 minutes.",
    "github.connectWithCode": "Connect with code", "github.startFailed": "Could not start the GitHub connection.",
    "github.restart": "Start the GitHub connection again from Settings.", "github.detailsMissing": "Could not receive the connection details.",
    "github.noRepositories": "No repositories are available for publishing. Check the GitHub App permissions.",
    "github.couldNotConnect": "Could not connect.", "github.repositoryTitle": "Select a publishing repository",
    "github.contentRootHelp": "Folder for articles. Usually content.", "github.bindRepository": "Connect this repository",
    "github.repositoryInfoMissing": "Could not receive the publishing destination details.", "github.connected": "GitHub connected: {name}",
    "github.repositoryConnectFailed": "Could not connect to the repository.", "github.reconnect": "Reconnect to GitHub.",
    "github.testSuccess": "GitHub connection test succeeded: {name}", "github.testFailed": "Could not verify the connection.",
  },
};

export function translate(key: string, language: string, variables: Record<string, string | number> = {}): string {
  const locale: UiLanguage = /^ja(?:-|$)/i.test(language) ? "ja" : "en";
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
