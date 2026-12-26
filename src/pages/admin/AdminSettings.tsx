import { useState } from 'react';
import { Loader2, KeyRound, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SEO } from '@/components/SEO';
import { adminApi } from '@/features/admin/adminApi';
import { useAdminAuth } from '@/features/admin/AdminAuthContext';
import { AdminAuthGate } from '@/features/admin/AdminAuthGate';
import { useToast } from '@/hooks/use-toast';

function AdminSettingsContent() {
  const { passwordUpdatedAt, lastLoginAt, expiresAt, refreshStatus } = useAdminAuth();
  const { toast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [revoking, setRevoking] = useState(false);

  const handleRotatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 12) {
      toast({ variant: 'destructive', title: 'Password too short', description: 'Use at least 12 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ variant: 'destructive', title: 'Mismatch', description: 'New passwords do not match.' });
      return;
    }
    setSaving(true);
    try {
      await adminApi.request('/rotate-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      await refreshStatus();
      toast({ title: 'Admin password rotated', description: 'Other active sessions have been revoked.' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Update failed', description: err instanceof Error ? err.message : 'Error' });
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeOthers = async () => {
    setRevoking(true);
    try {
      await adminApi.request('/revoke-sessions', { method: 'POST' });
      toast({ title: 'Other admin sessions revoked' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Failed', description: err instanceof Error ? err.message : 'Error' });
    } finally {
      setRevoking(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <SEO title="Admin Settings | QuizForge Admin" description="Security and password rotation." robots="noindex, nofollow" />
      <div className="border-b pb-4">
        <h1 className="font-display text-2xl font-semibold text-foreground">Admin Security Settings</h1>
      </div>

      <div className="rounded-xl border bg-card p-5 space-y-2 text-xs text-muted-foreground">
        <div>Last password rotation: <strong className="text-foreground">{passwordUpdatedAt ? new Date(passwordUpdatedAt).toLocaleString() : '—'}</strong></div>
        <div>Last login: <strong className="text-foreground">{lastLoginAt ? new Date(lastLoginAt).toLocaleString() : '—'}</strong></div>
        <div>Current session expires: <strong className="text-foreground">{expiresAt ? new Date(expiresAt).toLocaleString() : '—'}</strong></div>
      </div>

      <form onSubmit={handleRotatePassword} className="rounded-xl border bg-card p-5 space-y-4">
        <h2 className="font-semibold text-sm flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-primary" />
          Rotate Administrator Password
        </h2>
        <div className="space-y-1.5">
          <Label htmlFor="cur-pw">Current Password</Label>
          <Input id="cur-pw" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="new-pw">New Password (min 12 chars)</Label>
          <Input id="new-pw" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="conf-pw">Confirm New Password</Label>
          <Input id="conf-pw" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
        </div>
        <Button type="submit" disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
          Rotate Password
        </Button>
      </form>

      <div className="rounded-xl border bg-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="font-semibold text-sm flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-primary" />
            Revoke Other Admin Sessions
          </div>
          <p className="text-xs text-muted-foreground">Immediately invalidate all other active admin cookies.</p>
        </div>
        <Button type="button" variant="outline" onClick={() => void handleRevokeOthers()} disabled={revoking}>
          {revoking ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
          Revoke Others
        </Button>
      </div>
    </div>
  );
}

export default function AdminSettings() {
  return (
    <AdminAuthGate>
      <AdminSettingsContent />
    </AdminAuthGate>
  );
}
