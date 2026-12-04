.class public Lpl/oskar/rosyjski/Alarm;
.super Landroid/content/BroadcastReceiver;
.source "Alarm.java"


# direct methods
.method public constructor <init>()V
    .locals 0

    .line 5
    invoke-direct {p0}, Landroid/content/BroadcastReceiver;-><init>()V

    return-void
.end method


# virtual methods
.method public onReceive(Landroid/content/Context;Landroid/content/Intent;)V
    .locals 3

    .line 7
    if-nez p2, :cond_0

    const/4 v0, 0x0

    goto :goto_0

    :cond_0
    invoke-virtual {p2}, Landroid/content/Intent;->getAction()Ljava/lang/String;

    move-result-object v0

    .line 8
    :goto_0
    const-string v1, "pl.oskar.rosyjski.PRZYP"

    invoke-virtual {v1, v0}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v0

    if-eqz v0, :cond_1

    const-string v0, "t"

    const-wide/16 v1, 0x0

    invoke-virtual {p2, v0, v1, v2}, Landroid/content/Intent;->getLongExtra(Ljava/lang/String;J)J

    move-result-wide v0

    invoke-static {p1, v0, v1}, Lpl/oskar/rosyjski/Notif;->fire(Landroid/content/Context;J)V

    goto :goto_1

    .line 9
    :cond_1
    invoke-static {p1}, Lpl/oskar/rosyjski/Notif;->schedule(Landroid/content/Context;)V

    .line 10
    :goto_1
    return-void
.end method
