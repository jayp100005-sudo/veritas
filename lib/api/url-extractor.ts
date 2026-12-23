// Compatibility exports for existing API routes; implementation lives in /lib/ingest.
export {
  extractArticleText,
  ingestArticleUrl,
  parseArticleHtml,
  type IngestedArticle,
} from "@/lib/ingest/article";
export {
  assertPublicDnsResults,
  isPrivateAddress,
  resolvePublicAddress,
  validatePublicUrl,
} from "@/lib/ingest/ssrf";
