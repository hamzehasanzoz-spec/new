import React, { useState } from 'react';
import { Camera, Trash2, AlertTriangle, Loader2 } from 'lucide-react';
import { useIsMobile } from '../hooks/useMediaQuery';
import { confirmDialog } from '../lib/toast';
import { friendlyAction } from '../lib/friendlyError';

export default function Avatar({ 
  profile, 
  size = 40, 
  editable = false, 
  onUpload,
  onDelete,
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const isMobile = useIsMobile();

  const avatarUrl = profile?.avatar_url;
  const fullName = profile?.full_name || '';
  const initial = fullName.trim().charAt(0).toUpperCase() || '؟';

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setUploading(true);
    try {
      await onUpload(file);
    } catch (err) {
      setError(friendlyAction('رفع الصورة', err));
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!(await confirmDialog('حذف الصورة الرمزية؟'))) return;
    setError('');
    setUploading(true);
    try {
      await onDelete();
    } catch (err) {
      setError(friendlyAction('حذف الصورة', err));
    } finally {
      setUploading(false);
    }
  };

  const avatarContent = avatarUrl ? (
    <img
      src={avatarUrl}
      alt={fullName || 'صورة الحساب'}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        borderRadius: '50%',
      }}
    />
  ) : (
    <div style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: size * 0.45,
      fontWeight: 800,
      color: '#fff',
    }}>
      {initial}
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div style={{ position: 'relative' }}>
        <div style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: avatarUrl 
            ? 'transparent'
            : 'linear-gradient(135deg, #2A5C82 0%, #3B7BA8 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          border: '2px solid var(--border)',
          opacity: uploading ? 0.6 : 1,
        }}>
          {avatarContent}
        </div>

        {uploading && (
          <div style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0,0,0,0.4)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: size * 0.4,
          }}>
            <Loader2 size={Math.max(18, size * 0.35)} color="#fff" className="animate-spin" />
          </div>
        )}
      </div>

      {editable && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={uploading}
            style={{ display: 'none' }}
            id={`avatar-input-${profile?.id || 'default'}`}
          />
          <label
            htmlFor={`avatar-input-${profile?.id || 'default'}`}
            style={{
              background: 'var(--surface-soft)',
              color: 'var(--content-muted)',
              border: '1px solid var(--border)',
              padding: '3px 9px',
              borderRadius: 8,
              cursor: uploading ? 'not-allowed' : 'pointer',
              fontSize: '0.72em',
              fontWeight: 600,
              fontFamily: 'inherit',
              opacity: uploading ? 0.6 : 1,
            }}
          >
            {uploading ? '...' : <span className="inline-flex items-center gap-1"><Camera size={12} /> رفع صورة</span>}
          </label>

          {avatarUrl && (
            <button
              onClick={handleDelete}
              disabled={uploading}
              style={{
                background: 'transparent',
                border: '1px solid #DC2626',
                color: '#DC2626',
                padding: '3px 9px',
                borderRadius: 8,
                cursor: uploading ? 'not-allowed' : 'pointer',
                fontSize: '0.72em',
                fontWeight: 600,
                fontFamily: 'inherit',
              }}
            >
              <span className="inline-flex items-center gap-1"><Trash2 size={12} /> حذف</span>
            </button>
          )}
        </div>
      )}

      {error && (
        <div role="alert" className="text-center text-danger" style={{ fontSize: '0.78em', maxWidth: 200 }}>
          <span className="inline-flex items-center gap-1"><AlertTriangle size={14} /> {error}</span>
        </div>
      )}
    </div>
  );
}