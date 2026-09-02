import { useEffect, useState } from "react";
import axios from "axios";
import { format } from "date-fns";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { NotePencil, Storefront, InstagramLogo, Eye } from "@phosphor-icons/react";
import { API, CHANNELS } from "@/lib/constants";
import GeneratedPreview from "@/components/GeneratedPreview";

const channelIcon = { blogger: NotePencil, gbp: Storefront, meta: InstagramLogo };
const channelLabel = { blogger: "Blogger", gbp: "GBP", meta: "Meta" };

export default function History() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    axios
      .get(`${API}/campaigns`)
      .then(({ data }) => setItems(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="px-6 lg:px-12 py-8 lg:py-10 max-w-[1400px]">
      <div className="mb-8">
        <div className="text-xs uppercase tracking-[0.28em] text-[#D4AF37] gold-underline pb-1 inline-block">
          Ledger
        </div>
        <h2 className="font-serif text-4xl lg:text-5xl mt-4 text-[#F5F5F5]">
          Campaign History
        </h2>
        <p className="text-sm text-[#7a7a7a] mt-2 max-w-xl">
          Every published campaign lives here — with timestamps, category, and Pune location — to prevent duplicate outreach.
        </p>
      </div>

      <Card className="bg-[#0f0f0f] border-[#2A2A2A] overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-[#2A2A2A] hover:bg-transparent">
              <TableHead className="text-[#7a7a7a] uppercase text-[10px] tracking-[0.22em]">When</TableHead>
              <TableHead className="text-[#7a7a7a] uppercase text-[10px] tracking-[0.22em]">Category</TableHead>
              <TableHead className="text-[#7a7a7a] uppercase text-[10px] tracking-[0.22em]">Location</TableHead>
              <TableHead className="text-[#7a7a7a] uppercase text-[10px] tracking-[0.22em]">Channels</TableHead>
              <TableHead className="text-[#7a7a7a] uppercase text-[10px] tracking-[0.22em]">Photos</TableHead>
              <TableHead className="text-[#7a7a7a] uppercase text-[10px] tracking-[0.22em] w-24"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && (
              <TableRow className="border-[#2A2A2A]">
                <TableCell colSpan={6} className="text-center py-10 text-[#7a7a7a]">
                  Loading…
                </TableCell>
              </TableRow>
            )}
            {!loading && items.length === 0 && (
              <TableRow className="border-[#2A2A2A]">
                <TableCell colSpan={6} className="text-center py-16 text-[#7a7a7a]" data-testid="history-empty">
                  No campaigns published yet. Head back to the Command Deck to launch the first one.
                </TableCell>
              </TableRow>
            )}
            {items.map((row) => (
              <TableRow
                key={row.id}
                className="border-[#2A2A2A] hover:bg-[#141005] transition-colors"
                data-testid={`history-row-${row.id}`}
              >
                <TableCell className="text-[#C7C7C7] text-sm">
                  {format(new Date(row.created_at), "dd MMM yyyy · HH:mm")}
                </TableCell>
                <TableCell className="text-[#F5F5F5] font-medium text-sm">{row.category}</TableCell>
                <TableCell>
                  <Badge className="bg-[#141414] text-[#D4AF37] border border-[#2A2A2A] hover:bg-[#141414]">
                    {row.location}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex gap-1.5">
                    {row.channels.map((ch) => {
                      const Icon = channelIcon[ch];
                      return (
                        <span
                          key={ch}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] bg-[#141414] border border-[#2A2A2A] text-[#F5F5F5]"
                          title={channelLabel[ch]}
                        >
                          {Icon && <Icon size={12} className="text-[#D4AF37]" />}
                          {channelLabel[ch]}
                        </span>
                      );
                    })}
                  </div>
                </TableCell>
                <TableCell className="text-[#7a7a7a] text-sm">{row.image_ids?.length || 0}</TableCell>
                <TableCell>
                  <button
                    onClick={() => setSelected(row)}
                    data-testid={`history-view-${row.id}`}
                    className="inline-flex items-center gap-1.5 text-xs text-[#D4AF37] hover:text-[#F0C84B]"
                  >
                    <Eye size={14} /> View
                  </button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={!!selected} onOpenChange={(v) => !v && setSelected(null)}>
        <DialogContent className="bg-[#0A0A0A] border-[#2A2A2A] text-[#F5F5F5] max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl text-[#F5F5F5]">
              {selected?.category}
              <span className="text-sm font-sans text-[#7a7a7a] ml-2">· {selected?.location}</span>
            </DialogTitle>
          </DialogHeader>
          {selected && <GeneratedPreview assets={selected.assets} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
