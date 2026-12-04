.class Lpl/oskar/rosyjski/Hz$1;
.super Ljava/lang/Object;
.source "Hz.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lpl/oskar/rosyjski/Hz;->set(Z)V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic this$0:Lpl/oskar/rosyjski/Hz;

.field final synthetic val$max:Z


# direct methods
.method constructor <init>(Lpl/oskar/rosyjski/Hz;Z)V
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

    .line 26
    iput-object p1, p0, Lpl/oskar/rosyjski/Hz$1;->this$0:Lpl/oskar/rosyjski/Hz;

    iput-boolean p2, p0, Lpl/oskar/rosyjski/Hz$1;->val$max:Z

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .locals 4

    .line 28
    :try_start_0
    iget-object v0, p0, Lpl/oskar/rosyjski/Hz$1;->this$0:Lpl/oskar/rosyjski/Hz;

    iget-object v0, v0, Lpl/oskar/rosyjski/Hz;->a:Landroid/app/Activity;

    invoke-static {v0}, Lpl/oskar/rosyjski/Hz;->disp(Landroid/app/Activity;)Landroid/view/Display;

    move-result-object v0

    iget-boolean v1, p0, Lpl/oskar/rosyjski/Hz$1;->val$max:Z

    invoke-static {v0, v1}, Lpl/oskar/rosyjski/Hz;->pick(Landroid/view/Display;Z)Landroid/view/Display$Mode;

    move-result-object v0

    .line 29
    iget-object v1, p0, Lpl/oskar/rosyjski/Hz$1;->this$0:Lpl/oskar/rosyjski/Hz;

    iget-object v1, v1, Lpl/oskar/rosyjski/Hz;->a:Landroid/app/Activity;

    invoke-virtual {v1}, Landroid/app/Activity;->getWindow()Landroid/view/Window;

    move-result-object v1

    .line 30
    invoke-virtual {v1}, Landroid/view/Window;->getAttributes()Landroid/view/WindowManager$LayoutParams;

    move-result-object v2

    .line 31
    invoke-virtual {v0}, Landroid/view/Display$Mode;->getModeId()I

    move-result v3

    iput v3, v2, Landroid/view/WindowManager$LayoutParams;->preferredDisplayModeId:I

    .line 32
    invoke-virtual {v0}, Landroid/view/Display$Mode;->getRefreshRate()F

    move-result v0

    iput v0, v2, Landroid/view/WindowManager$LayoutParams;->preferredRefreshRate:F

    .line 33
    invoke-virtual {v1, v2}, Landroid/view/Window;->setAttributes(Landroid/view/WindowManager$LayoutParams;)V
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_0

    goto :goto_0

    .line 34
    :catchall_0
    move-exception v0

    :goto_0
    nop

    .line 35
    return-void
.end method
