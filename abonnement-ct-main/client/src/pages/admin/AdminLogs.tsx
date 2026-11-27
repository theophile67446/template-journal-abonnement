import { useState } from "react";
import { motion } from "framer-motion";
import { Clock, Globe, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useApp } from "@/contexts/AppContext";

export default function AdminLogs() {
  const { activityLogs } = useApp();
  const [search, setSearch] = useState("");
  const filtered = activityLogs.filter(
    (log) =>
      log.actor.toLowerCase().includes(search.toLowerCase()) ||
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.target.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Rechercher dans les logs..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="h-10 bg-white pl-10"
        />
      </div>

      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="overflow-hidden border-border/60">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/50">
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Date</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Acteur</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Action</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Cible</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((log) => (
                    <tr key={log.id} className="transition-colors hover:bg-secondary/30">
                      <td className="flex items-center gap-1.5 px-5 py-3 text-muted-foreground">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        {log.date}
                      </td>
                      <td className="px-5 py-3 font-semibold text-foreground">{log.actor}</td>
                      <td className="px-5 py-3 text-muted-foreground">{log.action}</td>
                      <td className="px-5 py-3 font-medium text-foreground">{log.target}</td>
                      <td className="flex items-center gap-1.5 px-5 py-3 text-muted-foreground">
                        <Globe className="h-3.5 w-3.5 shrink-0" />
                        {log.ip}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
