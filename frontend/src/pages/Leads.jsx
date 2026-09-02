import { useEffect, useState } from "react";
import axios from "axios";
import { format } from "date-fns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { WhatsappLogo, Phone, Users, MapPin, MagnifyingGlass } from "@phosphor-icons/react";
import { API, BRAND } from "@/lib/constants";

export default function Leads() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [areaFilter, setAreaFilter] = useState("all");

  useEffect(() => {
    axios
      .get(`${API}/leads`)
      .then(({ data }) => setItems(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = items.filter((l) => {
    if (areaFilter !== "all" && l.area !== areaFilter) return false;
    if (q && !`${l.name} ${l.area} ${l.interest || ""}`.toLowerCase().includes(q.toLowerCase()))
      return false;
    return true;
  });

  const areas = Array.from(new Set(items.map((i) => i.area))).sort();

  const byArea = areas.map((a) => ({
    area: a,
    count: items.filter((i) => i.area === a).length,
  }));

  const openWa = (l) => {
    const msg = encodeURIComponent(
      `Hi ${l.name}, this is Ashok Kumar from Shri Sagateshwar India. Thanks for reaching out from ${l.area}${
        l.interest ? ` regarding ${l.interest}` : ""
      }. Shall we lock a site visit this week?`
    );
    window.open(`https://wa.me/91${BRAND.phoneDigits}?text=${msg}`, "_blank", "noopener");
  };

  return (
    <div className="px-6 lg:px-12 py-8 lg:py-10 max-w-[1400px]">
      <div className="mb-8">
        <div className="text-xs uppercase tracking-[0.28em] text-[#D4AF37] gold-underline pb-1 inline-block">
          Inbox
        </div>
        <h2 className="font-serif text-4xl lg:text-5xl mt-4 text-[#F5F5F5]">
          Leads &amp; Enquiries
        </h2>
        <p className="text-sm text-[#7a7a7a] mt-2 max-w-xl">
          Every visitor who left their name inside the 3D Virtual Showroom lives here. Reply directly on WhatsApp — no copy-paste needed.
        </p>
      </div>

      {/* Stats + filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="bg-[#0f0f0f] border-[#2A2A2A] p-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full border border-[#D4AF37] text-[#D4AF37] flex items-center justify-center">
              <Users size={20} weight="fill" />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.22em] text-[#7a7a7a]">
                Total leads
              </div>
              <div className="font-serif text-3xl text-[#F5F5F5] leading-none mt-1" data-testid="leads-total">
                {items.length}
              </div>
            </div>
          </div>
        </Card>
        <Card className="bg-[#0f0f0f] border-[#2A2A2A] p-5">
          <div className="text-[10px] uppercase tracking-[0.22em] text-[#7a7a7a] mb-3">By Pune area</div>
          <div className="flex flex-wrap gap-2">
            {byArea.length === 0 && (
              <span className="text-xs text-[#7a7a7a]">Nothing yet</span>
            )}
            {byArea.map((b) => (
              <span
                key={b.area}
                className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded border border-[#2A2A2A] bg-[#141005] text-[#F5F5F5]"
              >
                <MapPin size={11} className="text-[#D4AF37]" />
                {b.area}
                <span className="text-[#D4AF37] font-semibold ml-1">{b.count}</span>
              </span>
            ))}
          </div>
        </Card>
        <Card className="bg-[#0f0f0f] border-[#2A2A2A] p-5">
          <div className="text-[10px] uppercase tracking-[0.22em] text-[#7a7a7a] mb-2">Filter</div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <MagnifyingGlass size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7a7a7a]" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search name / interest"
                data-testid="leads-search"
                className="pl-8 bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] h-10 text-sm focus-visible:ring-[#D4AF37] focus-visible:ring-1"
              />
            </div>
            <Select value={areaFilter} onValueChange={setAreaFilter}>
              <SelectTrigger
                data-testid="leads-area-filter"
                className="w-36 bg-[#141414] border-[#2A2A2A] text-[#F5F5F5] h-10 text-sm focus:ring-[#D4AF37] focus:ring-1"
              >
                <SelectValue placeholder="All areas" />
              </SelectTrigger>
              <SelectContent className="bg-[#121212] border-[#2A2A2A] text-[#F5F5F5]">
                <SelectItem value="all" className="focus:bg-[#1c1c1c] focus:text-[#D4AF37]">
                  All areas
                </SelectItem>
                {areas.map((a) => (
                  <SelectItem key={a} value={a} className="focus:bg-[#1c1c1c] focus:text-[#D4AF37]">
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Card>
      </div>

      <Card className="bg-[#0f0f0f] border-[#2A2A2A] overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-[#2A2A2A] hover:bg-transparent">
              <TableHead className="text-[#7a7a7a] uppercase text-[10px] tracking-[0.22em]">Name</TableHead>
              <TableHead className="text-[#7a7a7a] uppercase text-[10px] tracking-[0.22em]">Pune area</TableHead>
              <TableHead className="text-[#7a7a7a] uppercase text-[10px] tracking-[0.22em]">Interested in</TableHead>
              <TableHead className="text-[#7a7a7a] uppercase text-[10px] tracking-[0.22em]">Received</TableHead>
              <TableHead className="text-[#7a7a7a] uppercase text-[10px] tracking-[0.22em]">Source</TableHead>
              <TableHead className="text-[#7a7a7a] uppercase text-[10px] tracking-[0.22em]">Action</TableHead>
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
            {!loading && filtered.length === 0 && (
              <TableRow className="border-[#2A2A2A]">
                <TableCell
                  colSpan={6}
                  className="text-center py-16 text-[#7a7a7a]"
                  data-testid="leads-empty"
                >
                  {items.length === 0
                    ? "No leads yet — the showroom is warming up."
                    : "No leads match your filter."}
                </TableCell>
              </TableRow>
            )}
            {filtered.map((l) => (
              <TableRow
                key={l.id}
                className="border-[#2A2A2A] hover:bg-[#141005] transition-colors"
                data-testid={`lead-row-${l.id}`}
              >
                <TableCell className="text-[#F5F5F5] font-medium text-sm">{l.name}</TableCell>
                <TableCell>
                  <Badge className="bg-[#141414] text-[#D4AF37] border border-[#2A2A2A] hover:bg-[#141414]">
                    {l.area}
                  </Badge>
                </TableCell>
                <TableCell className="text-[#C7C7C7] text-sm">{l.interest || "—"}</TableCell>
                <TableCell className="text-[#7a7a7a] text-sm">
                  {format(new Date(l.created_at), "dd MMM · HH:mm")}
                </TableCell>
                <TableCell className="text-[#7a7a7a] text-xs">{l.source}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openWa(l)}
                      data-testid={`lead-wa-${l.id}`}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[#25D366] text-[#0A0A0A] text-xs font-semibold hover:bg-[#2FE175]"
                    >
                      <WhatsappLogo size={12} weight="fill" /> Reply
                    </button>
                    <a
                      href={`tel:+91${BRAND.phoneDigits}`}
                      data-testid={`lead-call-${l.id}`}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-[#D4AF37] text-[#D4AF37] text-xs hover:bg-[#141005]"
                    >
                      <Phone size={12} weight="fill" /> Call
                    </a>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
