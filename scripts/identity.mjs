import {createHash} from 'node:crypto';
import {basename,dirname,join} from 'node:path';
import {readFileSync} from 'node:fs';
import {proposalId} from './studio-ui.mjs';

export const digest = bytes => createHash('sha256').update(bytes).digest('hex');

// A numbered manifest owns its sources. No paths from feedback are ever opened.
export async function identity(file, spec, check) {
  const name=basename(file), id=proposalId(name);
  const {brand,title,colors,assets}=spec;
  if (!id || spec.schema!=='logo-identity/1' || ![brand,title].every(s=>typeof s==='string' && s.trim()))
    throw Error('Expected numbered logo-identity/1 manifest with brand and title');
  if (!Array.isArray(colors) || new Set(colors.map(c=>String(c).toLowerCase())).size<2 ||
      !colors.every(c=>/^#[a-f\d]{6}$/i.test(c))) throw Error('Supply distinct primary and secondary HEX colors');
  const parts={}, sources={};
  const roles=['symbol','word','horizontal','stacked'];
  if (assets?.icon) roles.push('icon');
  for (const role of roles) {
    const source=assets?.[role];
    if (typeof source!=='string' || !/^[^\\/:]+\.svg$/i.test(source) || proposalId(source)!==id)
      throw Error('Missing or invalid '+role+' for '+id);
    const part=await check(join(dirname(file),source));
    if (/<text\b/i.test(part.bytes.toString())) throw Error('Outline lettering in '+source);
    parts[role]=part;
    sources[role]={file:source,sha256:digest(part.bytes)};
  }
  if (new Set(roles.slice(0,4).map(role=>sources[role].sha256)).size!==4)
    throw Error('Provide four different assets for '+id);
  return {name,title,brand,colors,parts,sources,bytes:readFileSync(file)};
}
