.class Lpl/oskar/rosyjski/Pick$1;
.super Ljava/lang/Object;
.source "Pick.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lpl/oskar/rosyjski/Pick;->go(Ljava/lang/String;)V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic this$0:Lpl/oskar/rosyjski/Pick;

.field final synthetic val$m:Ljava/lang/String;


# direct methods
.method constructor <init>(Lpl/oskar/rosyjski/Pick;Ljava/lang/String;)V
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

    .line 34
    iput-object p1, p0, Lpl/oskar/rosyjski/Pick$1;->this$0:Lpl/oskar/rosyjski/Pick;

    iput-object p2, p0, Lpl/oskar/rosyjski/Pick$1;->val$m:Ljava/lang/String;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .locals 3

    .line 36
    :try_start_0
    new-instance v0, Landroid/content/Intent;

    iget-object v1, p0, Lpl/oskar/rosyjski/Pick$1;->this$0:Lpl/oskar/rosyjski/Pick;

    iget-object v1, v1, Lpl/oskar/rosyjski/Pick;->a:Landroid/app/Activity;

    const-class v2, Lpl/oskar/rosyjski/PickActivity;

    invoke-direct {v0, v1, v2}, Landroid/content/Intent;-><init>(Landroid/content/Context;Ljava/lang/Class;)V

    .line 37
    const-string v1, "m"

    iget-object v2, p0, Lpl/oskar/rosyjski/Pick$1;->val$m:Ljava/lang/String;

    invoke-virtual {v0, v1, v2}, Landroid/content/Intent;->putExtra(Ljava/lang/String;Ljava/lang/String;)Landroid/content/Intent;

    .line 38
    const/high16 v1, 0x10000

    invoke-virtual {v0, v1}, Landroid/content/Intent;->addFlags(I)Landroid/content/Intent;

    .line 39
    iget-object v1, p0, Lpl/oskar/rosyjski/Pick$1;->this$0:Lpl/oskar/rosyjski/Pick;

    iget-object v1, v1, Lpl/oskar/rosyjski/Pick;->a:Landroid/app/Activity;

    invoke-virtual {v1, v0}, Landroid/app/Activity;->startActivity(Landroid/content/Intent;)V
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_0

    .line 40
    goto :goto_0

    :catchall_0
    move-exception v0

    const/4 v0, 0x3

    sput v0, Lpl/oskar/rosyjski/Pick;->st:I

    .line 41
    :goto_0
    return-void
.end method
