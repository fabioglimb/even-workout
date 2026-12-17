import type { GlassScreen } from 'even-toolkit/glass-screen-router';
import { moveHighlight } from 'even-toolkit/glass-nav';
import { buildScrollableContent, DEFAULT_CONTENT_SLOTS } from 'even-toolkit/glass-display-builders';
import { buildStaticActionBar } from 'even-toolkit/action-bar';
import { truncate } from 'even-toolkit/text-utils';
import { t, getLanguageName } from '../../utils/i18n';
import type { WorkoutSnapshot, WorkoutActions } from '../shared';

/** Read-only key values of the phone settings. */
function settingsLines(snapshot: WorkoutSnapshot): string[] {
  const lang = snapshot.language;
  const view = snapshot.smartView;
  const lines = [
    `${t('settings.language', lang)}: ${getLanguageName(lang)}`,
    `${t('settings.smartView', lang)}: ${t(view.enabled ? 'glass.on' : 'glass.off', lang)}`,
  ];
  if (view.enabled) {
    lines.push(`${t('settings.defaultView', lang)}: ${t(view.defaultMode === 'smart' ? 'settings.viewSmart' : 'settings.viewFull', lang)}`);
    lines.push(`${t('settings.smartViewFields', lang)}: ${view.fields.map((f) => t(`settings.field.${f}`, lang)).join(', ')}`);
  }
  return lines.map((l) => truncate(l, 54));
}

const maxScroll = (snapshot: WorkoutSnapshot) => Math.max(0, settingsLines(snapshot).length - DEFAULT_CONTENT_SLOTS);

export const settingsScreen: GlassScreen<WorkoutSnapshot, WorkoutActions> = {
  display(snapshot, nav) {
    const lang = snapshot.language;
    return buildScrollableContent({
      title: t('settings.title', lang).toUpperCase(),
      actionBar: buildStaticActionBar([t('glass.back', lang)], 0),
      contentLines: settingsLines(snapshot),
      scrollPos: nav.highlightedIndex,
    });
  },

  action(action, nav, snapshot, ctx) {
    if (action.type === 'HIGHLIGHT_MOVE') {
      return { ...nav, highlightedIndex: moveHighlight(nav.highlightedIndex, action.direction, maxScroll(snapshot)) };
    }
    if (action.type === 'GO_BACK') ctx.navigate('/');
    return nav;
  },
};
