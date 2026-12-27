import type { T } from './texts';
import type { SubscribeCfg } from './content';
import type { SubLabels } from '@/components/Subscribe';

export const subLabels = (T: T, cfg: SubscribeCfg): SubLabels => ({
  femail: T('femail'), fwa: T('fwa'), fopt: T('fopt'), gconsent: T('gconsent'), gbtn: T('gbtn'), sbtn2: T('sbtn2'), sok: T('sok'), sdup: T('sdup'),
  gdone: T('gdone'), stitle: T('stitle'), ssub: T('ssub'), gtitle: T('gtitle'), gtext: T('gtext'), waReq: cfg.waReq, privacy: T('f-privacy')
});
