import { motion } from "framer-motion";
import { Eye, TrendingUp, Users } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { useApp } from "@/contexts/AppContext";

export default function AdminAnalytics() {
  const { editions, subscriptions, stats } = useApp();

  const dailyViews = editions
    .filter((edition) => edition.status === "published")
    .slice(0, 7)
    .reverse()
    .map((edition) => ({
      day: edition.date.slice(0, 5),
      views: edition.views,
    }));

  const monthlyGrowth = subscriptions
    .slice(0, 6)
    .reverse()
    .map((subscription, index) => ({
      month: `M${index + 1}`,
      abonnes: subscription.id * 12,
    }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {[
          {
            label: "Vues quotidiennes moy.",
            value: stats.avgDailyViews.toLocaleString("fr-FR"),
            icon: Eye,
            color: "bg-blue-50 text-blue-600",
          },
          {
            label: "Taux de renouvellement",
            value: `${stats.renewalRate}%`,
            icon: TrendingUp,
            color: "bg-emerald-50 text-emerald-600",
          },
          {
            label: "Total abonnes",
            value: stats.totalSubscribers.toLocaleString("fr-FR"),
            icon: Users,
            color: "bg-violet-50 text-violet-600",
          },

        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Card className="border-border/60">
              <CardContent className="p-4">
                <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg ${stat.color}`}>
                  <stat.icon className="h-4 w-4" />
                </div>
                <div className="mb-0.5 text-xs text-muted-foreground">{stat.label}</div>
                <div className="text-lg font-bold text-foreground">{stat.value}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="border-border/60">
            <CardContent className="p-5">
              <h3 className="mb-4 text-sm font-bold text-foreground">Evolution des vues</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyViews}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0ede6" />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#9CA3AF" }} />
                    <YAxis tick={{ fontSize: 12, fill: "#9CA3AF" }} />
                    <Tooltip
                      contentStyle={{
                        background: "white",
                        border: "1px solid #e5e1d8",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Area type="monotone" dataKey="views" stroke="#1B4332" fill="#1B4332" fillOpacity={0.1} strokeWidth={2} />

                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Card className="border-border/60">
            <CardContent className="p-5">
              <h3 className="mb-4 text-sm font-bold text-foreground">Croissance des abonnements</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyGrowth}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0ede6" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#9CA3AF" }} />
                    <YAxis tick={{ fontSize: 12, fill: "#9CA3AF" }} />
                    <Tooltip
                      contentStyle={{
                        background: "white",
                        border: "1px solid #e5e1d8",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Line type="monotone" dataKey="abonnes" stroke="#1B4332" strokeWidth={2.5} dot={{ r: 4, fill: "#1B4332" }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
