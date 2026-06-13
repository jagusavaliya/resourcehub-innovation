import { useParams, useNavigate } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAsset } from '@/hooks/useAssets';
import { useCustodyHistory } from '@/hooks/useCustody';
import { useWarranties } from '@/hooks/useWarranties';
import { ArrowLeft, QrCode, Package, FileText, ClipboardList } from 'lucide-react';
import { formatDate, formatDateTime, getStatusColor } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useState } from 'react';

export default function AssetDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: asset, isLoading } = useAsset(id);
  const { data: custodyHistory } = useCustodyHistory(id);
  const { data: warranties } = useWarranties();
  const [showQr, setShowQr] = useState(false);
  const assetWarranties = (warranties ?? []).filter(w => w.asset_id === id);

  if (isLoading) return <div className="p-6 text-center text-gray-500">Loading...</div>;
  if (!asset) return <div className="p-6 text-center text-gray-500">Asset not found</div>;

  return (
    <div>
      <Header title={asset.asset_name} subtitle={`${asset.asset_code} | ${asset.shortcode}`} />
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={() => navigate('/admin/assets')}><ArrowLeft className="h-4 w-4 mr-2" /> Back</Button>
          <Button variant="outline" onClick={() => setShowQr(true)}><QrCode className="h-4 w-4 mr-2" /> View QR</Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Package className="h-5 w-5 text-blue-600" /> Asset Details</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <DetailField label="Asset Name" value={asset.asset_name} />
                  <DetailField label="Asset Code" value={asset.asset_code} mono />
                  <DetailField label="Shortcode" value={asset.shortcode} mono />
                  <DetailField label="Type" value={asset.asset_type} />
                  <DetailField label="Brand" value={asset.brand} />
                  <DetailField label="Model" value={asset.model} />
                  <DetailField label="Serial Number" value={asset.serial_number} mono />
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Status</p>
                    <Badge className={getStatusColor(asset.status)}>{asset.status}</Badge>
                  </div>
                  <DetailField label="Lifecycle Phase" value={asset.lifecycle_phase} />
                  <DetailField label="Purchase Date" value={formatDate(asset.purchase_date)} />
                  <DetailField label="Warranty Expiry" value={formatDate(asset.warranty_expiry_date)} />
                  <DetailField label="Created" value={formatDateTime(asset.created_at)} />
                  <DetailField label="Notes" value={asset.notes} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><ClipboardList className="h-5 w-5 text-blue-600" /> Assignment History</CardTitle></CardHeader>
              <CardContent>
                {(custodyHistory ?? []).length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">No assignment history</p>
                ) : (
                  <div className="space-y-3">
                    {custodyHistory?.map(e => (
                      <div key={e.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">Assigned on {formatDate(e.assigned_at)}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">Expected return: {formatDate(e.expected_return_date)}</p>
                        </div>
                        <div className="text-right">
                          <Badge className={getStatusColor(e.status)}>{e.status}</Badge>
                          {e.returned_at && <p className="text-xs text-gray-500 mt-1">Returned: {formatDate(e.returned_at)}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><QrCode className="h-5 w-5 text-blue-600" /> QR Code</CardTitle></CardHeader>
              <CardContent className="flex justify-center">
                {asset.qr_code_url ? <img src={asset.qr_code_url} alt="QR" className="w-48 h-48 rounded-lg" /> : <p className="text-sm text-gray-500">No QR code</p>}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5 text-blue-600" /> Warranties</CardTitle></CardHeader>
              <CardContent>
                {assetWarranties.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">No warranties</p>
                ) : (
                  <div className="space-y-2">
                    {assetWarranties.map(w => (
                      <div key={w.id} className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800 text-sm">
                        <p className="font-medium text-gray-900 dark:text-white capitalize">{w.doc_type.replace(/_/g, ' ')}</p>
                        <p className="text-xs text-gray-500">{formatDate(w.warranty_start)} - {formatDate(w.warranty_end)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Dialog open={showQr} onOpenChange={setShowQr}>
        <DialogContent>
          <DialogHeader><DialogTitle>QR Code - {asset.asset_code}</DialogTitle></DialogHeader>
          <div className="flex justify-center p-4">{asset.qr_code_url && <img src={asset.qr_code_url} alt="QR" className="w-64 h-64" />}</div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DetailField({ label, value, mono }: { label: string; value: string | null | undefined; mono?: boolean }) {
  return <div><p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</p><p className={`text-sm text-gray-900 dark:text-white ${mono ? 'font-mono' : ''}`}>{value || '—'}</p></div>;
}
