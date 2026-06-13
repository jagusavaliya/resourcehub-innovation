import { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { useMaintenanceRequests, useUpdateMaintenanceRequest } from '@/hooks/useMaintenance';
import { Wrench, CheckCircle, Clock } from 'lucide-react';
import { formatDate, getStatusColor } from '@/lib/utils';

export default function Maintenance() {
  const { data: requests, isLoading } = useMaintenanceRequests();
  const updateReq = useUpdateMaintenanceRequest();
  const [filter, setFilter] = useState('all');
  const filtered = (requests ?? []).filter(r => filter === 'all' || r.status === filter);

  return (
    <div>
      <Header title="Maintenance Requests" subtitle="Track and manage maintenance issues" />
      <div className="p-6 space-y-4">
        <div className="flex items-center gap-3">
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span>Open: {(requests ?? []).filter(r => r.status === 'open').length}</span>
            <span>In Progress: {(requests ?? []).filter(r => r.status === 'in_progress').length}</span>
            <span>Resolved: {(requests ?? []).filter(r => r.status === 'resolved').length}</span>
          </div>
        </div>

        {isLoading ? (
          <p className="text-center text-gray-500 py-8">Loading...</p>
        ) : filtered.length === 0 ? (
          <Card><CardContent className="p-8 text-center"><Wrench className="h-12 w-12 text-gray-400 mx-auto mb-3" /><p className="text-gray-500">No maintenance requests</p></CardContent></Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(req => (
              <Card key={req.id}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{req.issue_title}</p>
                      <p className="text-xs text-gray-500 mt-1">{formatDate(req.created_at)}</p>
                    </div>
                    <Badge className={getStatusColor(req.priority)}>{req.priority}</Badge>
                  </div>
                  {req.issue_description && <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2">{req.issue_description}</p>}
                  <div className="flex items-center justify-between">
                    <Badge className={getStatusColor(req.status)}>{req.status.replace('_', ' ')}</Badge>
                    {req.status === 'open' && (
                      <Button size="sm" variant="outline" onClick={() => updateReq.mutateAsync({ id: req.id, status: 'in_progress' })}>
                        <Clock className="h-3 w-3 mr-1" /> Start
                      </Button>
                    )}
                    {req.status === 'in_progress' && (
                      <Button size="sm" onClick={() => updateReq.mutateAsync({ id: req.id, status: 'resolved' })}>
                        <CheckCircle className="h-3 w-3 mr-1" /> Resolve
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
