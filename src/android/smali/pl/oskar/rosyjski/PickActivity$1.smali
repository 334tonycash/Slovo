.class Lpl/oskar/rosyjski/PickActivity$1;
.super Ljava/lang/Object;
.source "PickActivity.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lpl/oskar/rosyjski/PickActivity;->onActivityResult(IILandroid/content/Intent;)V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic this$0:Lpl/oskar/rosyjski/PickActivity;

.field final synthetic val$b:[B


# direct methods
.method constructor <init>(Lpl/oskar/rosyjski/PickActivity;[B)V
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

    .line 58
    iput-object p1, p0, Lpl/oskar/rosyjski/PickActivity$1;->this$0:Lpl/oskar/rosyjski/PickActivity;

    iput-object p2, p0, Lpl/oskar/rosyjski/PickActivity$1;->val$b:[B

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .locals 1

    .line 58
    iget-object v0, p0, Lpl/oskar/rosyjski/PickActivity$1;->val$b:[B

    invoke-static {v0}, Lpl/oskar/rosyjski/Pick;->process([B)V

    return-void
.end method
