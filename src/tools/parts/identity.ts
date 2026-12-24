import { useContext, useLayoutEffect } from 'react';
import { IntakeContext } from '../../components/intake';

/**
 * Many tools are one tool opened on a certain setting. When that setting is changed, the page goes by the name of the tool it now is.
 * `family` says which tool belongs to which setting; tools outside it, such as Compress Image, keep their own name.
 */
export function useIdentity(family: Record<string, string>, picked: string[], preset: Record<string, unknown>) {
  const intake = useContext(IntakeContext), at = intake?.tool;
  const ids = at && Object.values(family).includes(at) ? picked.flatMap((k) => family[k] ?? []) : [], key = ids.join(), changed = (key && key !== at) || picked.length > 1;
  useLayoutEffect(() => { intake?.become(changed ? { ids, preset, formats: picked.length } : undefined); }, [picked.join(), at]);
  useLayoutEffect(() => () => intake?.become(undefined), []);
}
