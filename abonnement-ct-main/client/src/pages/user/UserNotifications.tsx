import { motion } from "framer-motion";
import { AlertTriangle, Bell, CheckCircle2, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useApp } from "@/contexts/AppContext";

export default function UserNotifications() {
  const { currentNotifications, currentSubscriber, setData } = useApp();

  function icon(type: string) {
    if (type === "warning") {
      return <AlertTriangle className="h-4 w-4" />;
    }
    if (type === "success") {
      return <CheckCircle2 className="h-4 w-4" />;
    }
    return <Info className="h-4 w-4" />;
  }

  function markAsRead(notificationId: number) {
    setData((previous) => ({
      ...previous,
      notifications: previous.notifications.map((notification) =>
        notification.id === notificationId ? { ...notification, read: true } : notification
      ),
    }));
  }

  function markAllAsRead() {
    setData((previous) => ({
      ...previous,
      notifications: previous.notifications.map((notification) =>
        notification.subscriberId === currentSubscriber?.id
          ? { ...notification, read: true }
          : notification
      ),
    }));
  }

  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={markAllAsRead}>
          Tout marquer comme lu
        </Button>
      </div>

      {currentNotifications.map((notification, index) => (
        <motion.div
          key={notification.id}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05 }}
        >
          <Card className={`border-border/60 ${!notification.read ? "border-l-4 border-l-ct-green bg-ct-green/[0.02]" : ""}`}>
            <CardContent className="flex items-start gap-4 p-4">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  notification.type === "info"
                    ? "bg-blue-50 text-blue-600"
                    : notification.type === "warning"
                      ? "bg-amber-50 text-amber-600"
                      : "bg-emerald-50 text-emerald-600"
                }`}
              >
                {icon(notification.type)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">{notification.title}</span>
                  {!notification.read && <span className="h-2 w-2 rounded-full bg-ct-green" />}
                </div>
                <p className="mb-1 text-xs text-muted-foreground">{notification.message}</p>
                <span className="text-[11px] text-muted-foreground/70">{notification.date}</span>
              </div>
              <div className="flex flex-col items-end gap-2">
                <Bell className="h-4 w-4 text-muted-foreground" />
                {!notification.read && (
                  <Button size="sm" variant="outline" onClick={() => markAsRead(notification.id)}>
                    Marquer lu
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
