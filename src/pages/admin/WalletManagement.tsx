import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { 
  Wallet, 
  Settings, 
  CheckCircle,
  AlertCircle,
  Activity,
  Save,
  Eye,
  EyeOff,
  Plug,
  Upload
} from 'lucide-react';
import { walletManagementService } from '@/services/walletManagementService';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';

const WalletManagement: React.FC = () => {
  const [formData, setFormData] = useState<{
    wallet_number: string;
    wallet_provider: 'paypay';
    rsa_private_key: string;
    rsa_public_key: string;
    sale_product_code: string;
    base_url: string;
    transfer_enabled: boolean;
  }>({
    wallet_number: '',
    wallet_provider: 'paypay',
    rsa_private_key: '',
    rsa_public_key: '',
    sale_product_code: '',
    base_url: '',
    transfer_enabled: false
  });
  const [showRsaPrivate, setShowRsaPrivate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const rsaPrivateKeyFileInputRef = useRef<HTMLInputElement>(null);
  const rsaPublicKeyFileInputRef = useRef<HTMLInputElement>(null);

  const { data: adminWalletConfig, refetch } = useQuery({
    queryKey: ['admin-wallet-config'],
    queryFn: async () => {
      try {
        const response = await walletManagementService.getAdminWalletConfig();
        return response.data;
      } catch (error) {
        console.error('Error loading admin wallet config:', error);
        return null;
      }
    },
  });

  useEffect(() => {
    if (adminWalletConfig?.admin_wallet) {
      setFormData({
        wallet_number: adminWalletConfig.admin_wallet.wallet_number || '',
        wallet_provider: adminWalletConfig.admin_wallet.wallet_provider || 'paypay',
        rsa_private_key: '',
        rsa_public_key: adminWalletConfig.admin_wallet.rsa_public_key || '',
        sale_product_code: adminWalletConfig.admin_wallet.sale_product_code || '',
        base_url: adminWalletConfig.admin_wallet.base_url || '',
        transfer_enabled: adminWalletConfig.admin_wallet.transfer_enabled || false
      });
    }
  }, [adminWalletConfig]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.wallet_number.trim()) {
      newErrors.wallet_number = 'Wallet number (e.g. PayPay member number) is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const savedWallet = adminWalletConfig?.admin_wallet;
  const hasSavedWalletNumber = !!savedWallet?.wallet_number;
  const isPartiallyConfigured = hasSavedWalletNumber && !adminWalletConfig?.is_ready;

  const handleSave = async () => {
    if (!validateForm()) {
      toast.error('Please fix the validation errors');
      return;
    }

    try {
      setSaving(true);
      await walletManagementService.updateAdminWalletConfig(formData);
      await refetch();
      toast.success('Admin wallet configuration saved successfully');
    } catch (error: any) {
      console.error('Error saving admin wallet config:', error);
      toast.error(error.message || 'Failed to save admin wallet configuration');
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    try {
      setTestingConnection(true);
      const result = await walletManagementService.testAdminWalletConnection();
      const d = result.data;
      if (d.mode === 'simulation') {
        toast.info(d.message || 'Running in simulation mode. Add API Key and Secret to connect for real.');
      } else if (d.connected) {
        toast.success(d.message || 'Connected to PayPay.', {
          description: d.balance != null ? `Balance: ${d.balance} ${d.currency || 'AOA'}` : undefined
        });
      } else {
        toast.warning(d.message || 'Connection test completed.');
      }
    } catch (error: any) {
      toast.error(error.message || 'Test connection failed');
    } finally {
      setTestingConnection(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between p-6 rounded-xl bg-gradient-to-r from-white to-slate-50 border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-water-blue bg-clip-text text-transparent">
            Wallet Management
          </h1>
          <p className="text-muted-foreground mt-1">Configure admin wallet for automatic commission transfers</p>
        </div>
        <Badge className="bg-gradient-to-r from-success to-success/80 text-white shadow-success animate-pulse-glow">
          <Activity className="w-4 h-4 mr-1" />
          Live System
        </Badge>
      </div>

      {/* Connection Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Connection Status
          </CardTitle>
          <CardDescription>
            Current status of your wallet API connection
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
            <div className="flex items-center gap-3">
              {adminWalletConfig?.is_ready ? (
                <>
                  <CheckCircle className="h-6 w-6 text-green-600" />
                  <div>
                    <p className="font-semibold text-green-800">Connected</p>
                    <p className="text-sm text-green-600">API connection is active and ready for transfers</p>
                  </div>
                </>
              ) : isPartiallyConfigured ? (
                <>
                  <AlertCircle className="h-6 w-6 text-amber-600" />
                  <div>
                    <p className="font-semibold text-amber-800">Partially configured</p>
                    <p className="text-sm text-amber-700">Member number saved. Add your RSA private key to enable live PayPay transfers.</p>
                  </div>
                </>
              ) : (
                <>
                  <AlertCircle className="h-6 w-6 text-red-600" />
                  <div>
                    <p className="font-semibold text-red-800">Not Connected</p>
                    <p className="text-sm text-red-600">Enter your PayPay member number and, when you have them, API credentials below</p>
                  </div>
                </>
              )}
            </div>
            <Badge variant={adminWalletConfig?.is_ready ? "default" : isPartiallyConfigured ? "secondary" : "destructive"}>
              {adminWalletConfig?.is_ready ? "Ready" : isPartiallyConfigured ? "Partial" : "Setup Required"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Admin Wallet Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            Admin Wallet Configuration
          </CardTitle>
          <CardDescription>
            Company connection only. Commission is deducted from this wallet and sent to influencers automatically. Influencers only provide their PayPay receive ID (member number, phone, or email)—they never enter RSA or API keys here.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="wallet_provider">Wallet Provider</Label>
              <Select
                value={formData.wallet_provider}
                onValueChange={(value) => setFormData({ ...formData, wallet_provider: value as any })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select wallet provider" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="paypay">PayPay</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="wallet_number">PayPay member number</Label>
              <Input
                id="wallet_number"
                value={formData.wallet_number}
                onChange={(e) => setFormData({ ...formData, wallet_number: e.target.value })}
                placeholder="e.g. 200003078207"
                className={errors.wallet_number ? 'border-red-500' : ''}
              />
              {errors.wallet_number && (
                <p className="text-sm text-red-600">{errors.wallet_number}</p>
              )}
              <p className="text-xs text-muted-foreground">From PayPay portal: Basic Information → Member Number</p>
            </div>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-4 space-y-3">
            <p className="text-sm font-medium text-amber-900">RSA keys (company only — for real PayPay API)</p>
            <p className="text-xs text-amber-800">Your private key signs requests to PayPay; PayPay’s public key verifies their responses. Paste the key below or upload a .pem file.</p>
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <Label htmlFor="rsa_private_key">Company RSA private key (optional until PayPay requires it)</Label>
                <div className="flex flex-col gap-2">
                  <div className="relative flex gap-2">
                    <Input
                      id="rsa_private_key"
                      type={showRsaPrivate ? 'text' : 'password'}
                      value={formData.rsa_private_key}
                      onChange={(e) => setFormData({ ...formData, rsa_private_key: e.target.value })}
                      placeholder="Paste key or upload .pem file; never shown again after save"
                      className="font-mono text-xs flex-1"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="shrink-0 px-3"
                      onClick={() => setShowRsaPrivate(!showRsaPrivate)}
                    >
                      {showRsaPrivate ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={rsaPrivateKeyFileInputRef}
                      id="rsa_private_key_file"
                      type="file"
                      accept=".pem,.key,application/x-pem-file,application/pem-certificate-chain,text/plain"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          const content = typeof reader.result === 'string' ? reader.result : '';
                          setFormData((prev) => ({ ...prev, rsa_private_key: content.trim() }));
                          toast.success(`Loaded private key from ${file.name}`);
                        };
                        reader.readAsText(file);
                        e.target.value = '';
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={() => rsaPrivateKeyFileInputRef.current?.click()}
                    >
                      <Upload className="h-4 w-4" />
                      Upload .pem file
                    </Button>
                    <span className="text-xs text-muted-foreground">PEM or single-line key</span>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="rsa_public_key">PayPay RSA public key (optional)</Label>
                <div className="flex flex-col gap-2">
                  <Input
                    id="rsa_public_key"
                    type="text"
                    value={formData.rsa_public_key}
                    onChange={(e) => setFormData({ ...formData, rsa_public_key: e.target.value })}
                    placeholder="Paste key or upload .pem file"
                    className="font-mono text-xs"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      ref={rsaPublicKeyFileInputRef}
                      id="rsa_public_key_file"
                      type="file"
                      accept=".pem,.key,.pub,application/x-pem-file,text/plain"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          const content = typeof reader.result === 'string' ? reader.result : '';
                          setFormData((prev) => ({ ...prev, rsa_public_key: content.trim() }));
                          toast.success(`Loaded public key from ${file.name}`);
                        };
                        reader.readAsText(file);
                        e.target.value = '';
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={() => rsaPublicKeyFileInputRef.current?.click()}
                    >
                      <Upload className="h-4 w-4" />
                      Upload .pem file
                    </Button>
                    <span className="text-xs text-muted-foreground">PEM or single-line key</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sale_product_code">Sale Product Code</Label>
              <Input
                id="sale_product_code"
                value={formData.sale_product_code}
                onChange={(e) => setFormData({ ...formData, sale_product_code: e.target.value })}
                placeholder="e.g. 050200030"
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground">Product code used in PayPay transfer requests. From your PayPay merchant agreement.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="base_url">Gateway URL</Label>
              <Input
                id="base_url"
                value={formData.base_url}
                onChange={(e) => setFormData({ ...formData, base_url: e.target.value })}
                placeholder="e.g. https://gateway.paypayafrica.com/gateway/recv.do"
                className="font-mono text-xs"
              />
              <p className="text-xs text-muted-foreground">PayPay API endpoint. Use test gateway for sandbox credentials.</p>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
            <div className="space-y-1">
              <Label htmlFor="transfer_enabled">Enable Automatic Transfers</Label>
              <p className="text-sm text-muted-foreground">
                When enabled, commissions will be automatically transferred to influencers after purchases
              </p>
            </div>
            <Switch
              id="transfer_enabled"
              checked={formData.transfer_enabled}
              onCheckedChange={(checked) => setFormData({ ...formData, transfer_enabled: checked })}
            />
          </div>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleTestConnection}
              disabled={testingConnection || !formData.wallet_number?.trim()}
            >
              {testingConnection ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                  Testing...
                </>
              ) : (
                <>
                  <Plug className="h-4 w-4 mr-2" />
                  Test connection
                </>
              )}
            </Button>
            <Button onClick={handleSave} disabled={saving} className="bg-gradient-to-r from-primary to-water-blue hover:shadow-primary shadow-md">
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Configuration
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* How It Works */}
      <Card>
        <CardHeader>
          <CardTitle>How Automatic Commission Transfers Work</CardTitle>
          <CardDescription>
            Understanding the commission transfer process
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center space-y-3">
              <div className="mx-auto w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-xl font-bold text-blue-600">1</span>
              </div>
              <h3 className="font-semibold">Customer Makes Purchase</h3>
              <p className="text-sm text-muted-foreground">Customer buys water through your platform</p>
            </div>
            <div className="text-center space-y-3">
              <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <span className="text-xl font-bold text-green-600">2</span>
              </div>
              <h3 className="font-semibold">Commission Calculated</h3>
              <p className="text-sm text-muted-foreground">System calculates commission for the influencer</p>
            </div>
            <div className="text-center space-y-3">
              <div className="mx-auto w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <span className="text-xl font-bold text-purple-600">3</span>
              </div>
              <h3 className="font-semibold">Automatic Transfer</h3>
              <p className="text-sm text-muted-foreground">Commission is automatically sent to influencer's wallet</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default WalletManagement;
