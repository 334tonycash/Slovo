.class public Lpl/oskar/rosyjski/ImmRunnable;
.super Ljava/lang/Object;
.source "ImmRunnable.java"

# interfaces
.implements Ljava/lang/Runnable;


# instance fields
.field private act:Landroid/app/Activity;

.field private on:Z


# direct methods
.method public constructor <init>(Landroid/app/Activity;Z)V
    .locals 0

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Lpl/oskar/rosyjski/ImmRunnable;->act:Landroid/app/Activity;

    iput-boolean p2, p0, Lpl/oskar/rosyjski/ImmRunnable;->on:Z

    return-void
.end method


# virtual methods
.method public run()V
    .locals 4

    :try_start_0
    iget-object v0, p0, Lpl/oskar/rosyjski/ImmRunnable;->act:Landroid/app/Activity;

    invoke-virtual {v0}, Landroid/app/Activity;->getWindow()Landroid/view/Window;

    move-result-object v0

    invoke-virtual {v0}, Landroid/view/Window;->getDecorView()Landroid/view/View;

    move-result-object v1

    invoke-virtual {v1}, Landroid/view/View;->getSystemUiVisibility()I

    move-result v2

    const/16 v3, 0x1006

    iget-boolean v0, p0, Lpl/oskar/rosyjski/ImmRunnable;->on:Z

    if-eqz v0, :cond_0

    or-int/2addr v2, v3

    goto :goto_0

    :cond_0
    not-int v3, v3

    and-int/2addr v2, v3

    :goto_0
    invoke-virtual {v1, v2}, Landroid/view/View;->setSystemUiVisibility(I)V
    :try_end_0
    .catch Ljava/lang/Throwable; {:try_start_0 .. :try_end_0} :catch_0

    :catch_0
    return-void
.end method
