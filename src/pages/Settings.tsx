import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { useToast } from '@/hooks/use-toast';
import type { ElectricityCategory } from '@/lib/tariff';
import { Loader2, Save, User, Building2, Languages } from 'lucide-react';

export default function Settings() {
  const { profile, updateProfile } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [category, setCategory] = useState<ElectricityCategory>(
    profile?.electricity_category || 'domestic'
  );

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const { error } = await updateProfile({
        full_name: fullName,
        electricity_category: category,
        preferred_language: language,
      });

      if (error) throw error;

      toast({
        title: 'Settings saved',
        description: 'Your profile has been updated successfully',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update settings',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-foreground">
            {t.nav.settings}
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage your account and preferences
          </p>
        </div>

        <div className="bg-card rounded-xl border border-border p-6 space-y-6">
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <User className="h-5 w-5" />
            Profile Information
          </h2>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">{t.auth.fullName}</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                value={profile?.user_id ? 'Loading...' : ''}
                disabled
                className="bg-muted"
              />
              <p className="text-xs text-muted-foreground">
                Email cannot be changed
              </p>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border p-6 space-y-6">
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Electricity Connection
          </h2>

          <div className="space-y-2">
            <Label htmlFor="category">{t.auth.category}</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as ElectricityCategory)}>
              <SelectTrigger>
                <SelectValue placeholder="Select your category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="domestic">{t.categories.domestic}</SelectItem>
                <SelectItem value="commercial">{t.categories.commercial}</SelectItem>
                <SelectItem value="hostel">{t.categories.hostel}</SelectItem>
                <SelectItem value="shop">{t.categories.shop}</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              This affects your tariff calculation based on TANGEDCO rates
            </p>
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border p-6 space-y-6">
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Languages className="h-5 w-5" />
            Language Preferences
          </h2>

          <div className="space-y-2">
            <Label>Display Language</Label>
            <div className="flex gap-3">
              <Button
                variant={language === 'en' ? 'default' : 'outline'}
                onClick={() => setLanguage('en')}
                className="flex-1"
              >
                English
              </Button>
              <Button
                variant={language === 'ta' ? 'default' : 'outline'}
                onClick={() => setLanguage('ta')}
                className="flex-1"
              >
                தமிழ் (Tamil)
              </Button>
            </div>
          </div>
        </div>

        <Button
          onClick={handleSave}
          disabled={isLoading}
          className="w-full bg-gradient-primary hover:opacity-90"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              {t.common.save} Changes
            </>
          )}
        </Button>
      </div>
    </DashboardLayout>
  );
}
