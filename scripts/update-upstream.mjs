import { parseCli, readJson, resolveProjectPath, writeJsonAtomic } from './lib/files.mjs';
import { fetchPackageMetadata } from './lib/packages.mjs';

function registryFor(manifest) {
  return process.env.NPM_REGISTRY || manifest.registry || 'https://registry.npmjs.org';
}

async function resolveVersion(requested, manifest) {
  if (requested && requested !== 'latest') return requested;
  const metadata = await fetchPackageMetadata('n8n', 'latest', registryFor(manifest));
  return metadata.version;
}

async function main() {
  const { flags, positional } = parseCli();
  const requested = flags.version ?? positional[0] ?? (flags.latest ? 'latest' : undefined);
  if (!requested) {
    console.error('用法: node scripts/update-upstream.mjs --latest | --version <n8n版本>');
    process.exitCode = 1;
    return;
  }
  const current = readJson(resolveProjectPath('upstream.json'));
  const registry = registryFor(current);
  const version = await resolveVersion(requested, current);
  const n8n = await fetchPackageMetadata('n8n', version, registry);
  const deps = n8n.dependencies ?? {};
  const editorUiVersion = deps['n8n-editor-ui'];
  const nodesBaseVersion = deps['n8n-nodes-base'];
  const langchainVersion = deps['@n8n/n8n-nodes-langchain'];
  if (!editorUiVersion || !nodesBaseVersion || !langchainVersion) {
    throw new Error(`n8n@${version} 依赖结构与预期不一致，无法确定 editor-ui / nodes-base / langchain 版本`);
  }
  let i18nVersion = editorUiVersion;
  try {
    const i18n = await fetchPackageMetadata('@n8n/i18n', i18nVersion, registry);
    if (i18n.version) i18nVersion = i18n.version;
  } catch {
    const i18n = await fetchPackageMetadata('@n8n/i18n', version, registry);
    i18nVersion = i18n.version;
  }
  const next = {
    ...current,
    n8nVersion: version,
    editorUiVersion,
    i18nVersion,
    nodesBaseVersion,
    langchainVersion,
    baseImage: `ghcr.io/n8n-io/n8n:${version}`,
  };
  writeJsonAtomic(resolveProjectPath('upstream.json'), next);
  console.log(`上游版本: ${current.n8nVersion} -> ${next.n8nVersion}`);
  console.log(`editor-ui: ${current.editorUiVersion} -> ${next.editorUiVersion}`);
  console.log(`i18n: ${current.i18nVersion} -> ${next.i18nVersion}`);
  console.log(`nodes-base: ${current.nodesBaseVersion} -> ${next.nodesBaseVersion}`);
  console.log(`langchain: ${current.langchainVersion} -> ${next.langchainVersion}`);
  console.log('请继续执行: node scripts/sync-upstream.mjs && node scripts/translate.mjs');
}

main().catch((error) => {
  console.error(`更新上游版本失败: ${error.message}`);
  process.exitCode = 1;
});
