.class Lpl/oskar/rosyjski/Notif$1;
.super Ljava/lang/Object;
.source "Notif.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lpl/oskar/rosyjski/Notif;->ask(Z)V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic this$0:Lpl/oskar/rosyjski/Notif;

.field final synthetic val$orSettings:Z


# direct methods
.method constructor <init>(Lpl/oskar/rosyjski/Notif;Z)V
    .locals 0
    .annotation system Ldalvik/annotation/MethodParameters;
        accessFlags = {
            0x8010,
            0x1010
        }
        names = {
            null,
            null
        }
    .end annotation

    .annotation system Ldalvik/annotation/Signature;
        value = {
            "()V"
        }
    .end annotation

    .line 42
    iput-object p1, p0, Lpl/oskar/rosyjski/Notif$1;->this$0:Lpl/oskar/rosyjski/Notif;

    iput-boolean p2, p0, Lpl/oskar/rosyjski/Notif$1;->val$orSettings:Z

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .locals 7

    .line 44
    const-string v0, "asked"

    const-string v1, "android.permission.POST_NOTIFICATIONS"

    :try_start_0
    iget-object v2, p0, Lpl/oskar/rosyjski/Notif$1;->this$0:Lpl/oskar/rosyjski/Notif;

    iget-object v2, v2, Lpl/oskar/rosyjski/Notif;->a:Landroid/app/Activity;

    invoke-static {v2}, Lpl/oskar/rosyjski/Notif;->p(Landroid/content/Context;)Landroid/content/SharedPreferences;

    move-result-object v2

    .line 45
    const/4 v3, 0x0

    invoke-interface {v2, v0, v3}, Landroid/content/SharedPreferences;->getBoolean(Ljava/lang/String;Z)Z

    move-result v4

    .line 46
    sget v5, Landroid/os/Build$VERSION;->SDK_INT:I

    const/16 v6, 0x21

    if-lt v5, v6, :cond_1

    iget-object v5, p0, Lpl/oskar/rosyjski/Notif$1;->this$0:Lpl/oskar/rosyjski/Notif;

    iget-object v5, v5, Lpl/oskar/rosyjski/Notif;->a:Landroid/app/Activity;

    invoke-virtual {v5, v1}, Landroid/app/Activity;->checkSelfPermission(Ljava/lang/String;)I

    move-result v5

    if-eqz v5, :cond_1

    if-eqz v4, :cond_0

    iget-object v4, p0, Lpl/oskar/rosyjski/Notif$1;->this$0:Lpl/oskar/rosyjski/Notif;

    iget-object v4, v4, Lpl/oskar/rosyjski/Notif;->a:Landroid/app/Activity;

    .line 47
    invoke-virtual {v4, v1}, Landroid/app/Activity;->shouldShowRequestPermissionRationale(Ljava/lang/String;)Z

    move-result v4

    if-eqz v4, :cond_1

    .line 48
    :cond_0
    invoke-interface {v2}, Landroid/content/SharedPreferences;->edit()Landroid/content/SharedPreferences$Editor;

    move-result-object v2

    const/4 v4, 0x1

    invoke-interface {v2, v0, v4}, Landroid/content/SharedPreferences$Editor;->putBoolean(Ljava/lang/String;Z)Landroid/content/SharedPreferences$Editor;

    move-result-object v0

    invoke-interface {v0}, Landroid/content/SharedPreferences$Editor;->apply()V

    .line 49
    iget-object v0, p0, Lpl/oskar/rosyjski/Notif$1;->this$0:Lpl/oskar/rosyjski/Notif;

    iget-object v0, v0, Lpl/oskar/rosyjski/Notif;->a:Landroid/app/Activity;

    new-array v2, v4, [Ljava/lang/String;

    aput-object v1, v2, v3

    const/16 v1, 0x4d

    invoke-virtual {v0, v2, v1}, Landroid/app/Activity;->requestPermissions([Ljava/lang/String;I)V

    goto :goto_0

    .line 50
    :cond_1
    iget-boolean v0, p0, Lpl/oskar/rosyjski/Notif$1;->val$orSettings:Z

    if-eqz v0, :cond_2

    iget-object v0, p0, Lpl/oskar/rosyjski/Notif$1;->this$0:Lpl/oskar/rosyjski/Notif;

    invoke-virtual {v0}, Lpl/oskar/rosyjski/Notif;->openSettings()V
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_0

    goto :goto_0

    .line 51
    :catchall_0
    move-exception v0

    :cond_2
    :goto_0
    nop

    .line 52
    return-void
.end method
