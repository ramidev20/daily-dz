import { usePrices } from '../data/prices';
import { useT } from '../i18n';
import { Badge } from './kit';

/** Where prices come from: demo data, live API, or API unreachable. */
export function SourceBadge() {
  const { t } = useT();
  const status = usePrices((s) => s.status);
  if (status === 'live') return <Badge label={t.common.live} tone="green" icon="access-point" />;
  if (status === 'error') return <Badge label={t.common.offline} tone="red" icon="cloud-off-outline" />;
  return <Badge label={t.common.demo} tone="amber" icon="flask-outline" />;
}
