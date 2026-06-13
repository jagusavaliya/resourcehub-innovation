import { useState, useRef } from 'react';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useLookupAsset } from '@/hooks/useAssets';
import { QrCode, Search, Camera, Package } from 'lucide-react';
import { formatDate, getStatusColor } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { HardwareAsset } from '@/types';

export default function LookupAsset() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<HardwareAsset | null>(null);
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const lookup = useLookupAsset();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;
    setError('');
    try {
      const data = await lookup.mutateAsync(query.trim());
      if (data) { setResult(data); setError(''); }
      else { setResult(null); setError('No asset found matching that code'); }
    } catch { setError('Search failed. Please try again.'); }
  };

  const startScanner = async () => {
    setScanning(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play(); }
    } catch { setError('Camera access denied'); setScanning(false); }
  };

  const stopScanner = () => {
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    setScanning(false);
  };

  return (
    <div>
      <Header title="Lookup Asset" subtitle="Search by code, shortcode, or scan QR" />
      <div className="p-6 max-w-3xl space-y-6">
        <Card>
          <CardContent className="p-6">
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input placeholder="Enter asset code, shortcode, or serial number..." value={query} onChange={e => setQuery(e.target.value)} className="pl-10" />
                </div>
                <Button type="submit" disabled={lookup.isPending}>Search</Button>
              </div>
              <Button type="button" variant="outline" onClick={scanning ? stopScanner : startScanner}>
                <Camera className="h-4 w-4 mr-2" />{scanning ? 'Stop Scanner' : 'Scan QR Code'}
              </Button>
            </form>
            {scanning && (
              <div className="mt-4 relative">
                <video ref={videoRef} className="w-full rounded-lg bg-black" style={{ maxHeight: '300px' }} />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-48 h-48 border-2 border-blue-500 rounded-lg" />
                </div>
                <p className="text-center text-sm text-gray-500 mt-2">Point camera at QR code</p>
              </div>
            )}
          </CardContent>
        </Card>

        {error && <div className="p-3 rounded-lg bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400 text-sm">{error}</div>}

        {result && (
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Package className="h-5 w-5 text-blue-600" /> Asset Found</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <DetailField label="Asset Name" value={result.asset_name} />
                <DetailField label="Asset Code" value={result.asset_code} mono />
                <DetailField label="Shortcode" value={result.shortcode} mono />
                <DetailField label="Type" value={result.asset_type} />
                <DetailField label="Brand" value={result.brand} />
                <DetailField label="Model" value={result.model} />
                <DetailField label="Serial Number" value={result.serial_number} mono />
                <div><p className="text-xs text-gray-500 mb-1">Status</p><Badge className={getStatusColor(result.status)}>{result.status}</Badge></div>
                <DetailField label="Purchase Date" value={formatDate(result.purchase_date)} />
                <DetailField label="Warranty Expiry" value={formatDate(result.warranty_expiry_date)} />
              </div>
              {result.qr_code_url && (
                <Button variant="outline" size="sm" className="mt-4" onClick={() => setShowQr(true)}>
                  <QrCode className="h-4 w-4 mr-2" /> View QR Code
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        <Dialog open={showQr} onOpenChange={setShowQr}>
          <DialogContent>
            <DialogHeader><DialogTitle>QR Code</DialogTitle></DialogHeader>
            {result?.qr_code_url && <div className="flex justify-center p-4"><img src={result.qr_code_url} alt="QR Code" className="w-64 h-64" /></div>}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

function DetailField({ label, value, mono }: { label: string; value: string | null | undefined; mono?: boolean }) {
  return <div><p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</p><p className={`text-sm text-gray-900 dark:text-white ${mono ? 'font-mono' : ''}`}>{value || '—'}</p></div>;
}
