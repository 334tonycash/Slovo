.class Lpl/oskar/rosyjski/Sync$1$1;
.super Ljava/lang/Object;
.source "Sync.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lpl/oskar/rosyjski/Sync$1;->run()V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic this$1:Lpl/oskar/rosyjski/Sync$1;

.field final synthetic val$url:Ljava/lang/String;


# direct methods
.method constructor <init>(Lpl/oskar/rosyjski/Sync$1;Ljava/lang/String;)V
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

    .line 56
    iput-object p1, p0, Lpl/oskar/rosyjski/Sync$1$1;->this$1:Lpl/oskar/rosyjski/Sync$1;

    iput-object p2, p0, Lpl/oskar/rosyjski/Sync$1$1;->val$url:Ljava/lang/String;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .locals 3

    .line 57
    :try_start_0
    new-instance v0, Landroid/content/Intent;

    const-string v1, "android.intent.action.VIEW"

    iget-object v2, p0, Lpl/oskar/rosyjski/Sync$1$1;->val$url:Ljava/lang/String;

    invoke-static {v2}, Landroid/net/Uri;->parse(Ljava/lang/String;)Landroid/net/Uri;

    move-result-object v2

    invoke-direct {v0, v1, v2}, Landroid/content/Intent;-><init>(Ljava/lang/String;Landroid/net/Uri;)V

    const/high16 v1, 0x10000000

    invoke-virtual {v0, v1}, Landroid/content/Intent;->addFlags(I)Landroid/content/Intent;

    iget-object v1, p0, Lpl/oskar/rosyjski/Sync$1$1;->this$1:Lpl/oskar/rosyjski/Sync$1;

    iget-object v1, v1, Lpl/oskar/rosyjski/Sync$1;->this$0:Lpl/oskar/rosyjski/Sync;

    iget-object v1, v1, Lpl/oskar/rosyjski/Sync;->a:Landroid/app/Activity;

    invoke-virtual {v1, v0}, Landroid/app/Activity;->startActivity(Landroid/content/Intent;)V
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_0

    .line 58
    goto :goto_0

    :catchall_0
    move-exception v0

    iget-object v0, p0, Lpl/oskar/rosyjski/Sync$1$1;->this$1:Lpl/oskar/rosyjski/Sync$1;

    iget-object v0, v0, Lpl/oskar/rosyjski/Sync$1;->this$0:Lpl/oskar/rosyjski/Sync;

    const-string v1, "brak przegl\u0105darki"

    invoke-virtual {v0, v1}, Lpl/oskar/rosyjski/Sync;->fail(Ljava/lang/String;)V

    .line 59
    :goto_0
    return-void
.end method
