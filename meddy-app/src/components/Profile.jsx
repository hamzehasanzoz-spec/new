import React, { useState } from 'react';
import { Pencil, X } from 'lucide-react';
import { Page, PageHeader } from './ui/Page';
import Button from './ui/Button';
import SegmentedTabs from './ui/SegmentedTabs';
import ProfileIdentity from '../features/profile/ProfileIdentity';
import AcademicRecords from '../features/profile/AcademicRecords';
import ProfileSettings from '../features/profile/ProfileSettings';
import ProfileData from '../features/profile/ProfileData';

const PROFILE_TABS = [
  { id: 'academic', label: 'السجل الأكاديمي', panelId: 'profile-panel-academic' },
  { id: 'settings', label: 'الإعدادات', panelId: 'profile-panel-settings' },
  { id: 'data', label: 'بياناتي', panelId: 'profile-panel-data' },
];

/**
 * حسابي — هوية ثابتة في الأعلى، ثم ثلاثة أقسام واضحة:
 * السجل الأكاديمي · الإعدادات · بياناتي. كل قسم في وحدات مستقلة.
 */
export default function Profile({ profile, session, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState('academic');
  const activePanel = PROFILE_TABS.find((t) => t.id === tab)?.panelId || 'profile-panel-academic';

  return (
    <Page>
      <PageHeader
        title="حسابي"
        description="بياناتك وسجلك الأكاديمي وإعداداتك في مكان واحد."
        actions={(
          <Button
            variant={editing ? 'outline' : 'primary'}
            size="sm"
            onClick={() => setEditing((v) => !v)}
          >
            {editing ? <X size={15} /> : <Pencil size={15} />}
            {editing ? 'إلغاء' : 'تعديل البيانات'}
          </Button>
        )}
      />

      <ProfileIdentity
        profile={profile}
        session={session}
        editing={editing}
        onEditingChange={setEditing}
        onUpdate={onUpdate}
      />

      <SegmentedTabs
        items={PROFILE_TABS}
        value={tab}
        onChange={setTab}
        idBase="profile"
        ariaLabel="أقسام حسابي"
      />

      <div
        role="tabpanel"
        id={activePanel}
        aria-labelledby={`profile-tab-${tab}`}
      >
        {tab === 'academic' && (
          <AcademicRecords session={session} defaultYear={profile?.year} />
        )}
        {tab === 'settings' && (
          <ProfileSettings session={session} />
        )}
        {tab === 'data' && (
          <ProfileData session={session} />
        )}
      </div>

      <div className="pb-2 text-center text-[11px] text-content-subtle">
        MEDDY BUDDY · الإصدار {typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0'}
        {' · '}
        <a href="/privacy.html" target="_blank" rel="noreferrer" className="font-semibold text-brand hover:underline">
          الخصوصية
        </a>
      </div>
    </Page>
  );
}
