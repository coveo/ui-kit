import HistoryStore from '../../api/analytics/coveo.analytics/history-store.js';
import type {ConfigurationSection, QuerySection} from '../../state/state-sections.js';

export const addEntryInActionsHistory = async (
  state: ConfigurationSection & Partial<QuerySection>
) => {
  if (state.configuration.analytics.enabled) {
    await HistoryStore.getInstance().addElementAsync({
      name: 'Query',
      ...(state.query?.q && {
        value: state.query.q,
      }),
      time: JSON.stringify(new Date()),
    });
  }
};
