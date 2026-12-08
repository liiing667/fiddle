import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { settingsApi } from '../../../ipc/renderer';
import { showToast } from '../../../ui';
import { useAppState } from '../../state';
import { toastError } from '../../toast-error';

const shown = new Set<string>();

export function StorageNotices() {
  const { t } = useTranslation('settings');
  const app = useAppState();
  const notices = app?.storageNotices;

  useEffect(() => {
    for (const notice of notices ?? []) {
      if (shown.has(notice.id)) continue;
      shown.add(notice.id);
      const saveFailed = notice.kind === 'save-failed';
      const kind =
        notice.kind === 'corrupt' ? 'corrupt' : saveFailed ? 'saveFailed' : 'newer';
      showToast({
        tone: saveFailed ? 'error' : 'warning',
        title: t(`notice.${kind}.title`, { file: notice.file }),
        description: t(`notice.${kind}.description`),
        actionLabel: t(saveFailed ? 'notice.retry' : 'notice.dismiss'),
        onAction: () => {
          if (saveFailed) {
            // Re-send the current in-memory value. Main writes the whole settings store,
            // so this retries every coalesced change that failed with the same write.
            const key = notice.settingKey ?? 'theme';
            const value = app?.settings[key] ?? app?.settings.theme;
            settingsApi
              .SetSetting(key, value)
              .catch((error: unknown) => toastError(error, t('changeFailed')));
            return;
          }
          settingsApi.DismissStorageNotice(notice.id).catch(() => undefined);
        },
      });
    }
  }, [app, notices, t]);

  return null;
}
