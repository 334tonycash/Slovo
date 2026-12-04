.class public Lpl/oskar/rosyjski/BarsRunnable;
.super Ljava/lang/Object;
.source "BarsRunnable.java"

# interfaces
.implements Ljava/lang/Runnable;


# instance fields
.field private act:Landroid/app/Activity;

.field private color:I

.field private dark:Z


# direct methods
.method public constructor <init>(Landroid/app/Activity;IZ)V
    .locals 0

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Lpl/oskar/rosyjski/BarsRunnable;->act:Landroid/app/Activity;

    iput p2, p0, Lpl/oskar/rosyjski/BarsRunnable;->color:I

    iput-boolean p3, p0, Lpl/oskar/rosyjski/BarsRunnable;->dark:Z

    return-void
.end method


# virtual methods
.method public run()V
    .locals 5

    :try_start_0
    iget-object v0, p0, Lpl/oskar/rosyjski/BarsRunnable;->act:Landroid/app/Activity;

    invoke-virtual {v0}, Landroid/app/Activity;->getWindow()Landroid/view/Window;

    move-result-object v0

    iget v1, p0, Lpl/oskar/rosyjski/BarsRunnable;->color:I

    invoke-virtual {v0, v1}, Landroid/view/Window;->setStatusBarColor(I)V

    invoke-virtual {v0, v1}, Landroid/view/Window;->setNavigationBarColor(I)V

    invoke-virtual {v0}, Landroid/view/Window;->getDecorView()Landroid/view/View;

    move-result-object v2

    invoke-virtual {v2}, Landroid/view/View;->getSystemUiVisibility()I

    move-result v3

    const/16 v4, 0x2010

    iget-boolean v1, p0, Lpl/oskar/rosyjski/BarsRunnable;->dark:Z

    if-eqz v1, :cond_0

    not-int v4, v4

    and-int/2addr v3, v4

    goto :goto_0

    :cond_0
    or-int/2addr v3, v4

    :goto_0
    invoke-virtual {v2, v3}, Landroid/view/View;->setSystemUiVisibility(I)V
    :try_end_0
    .catch Ljava/lang/Throwable; {:try_start_0 .. :try_end_0} :catch_0

    :catch_0
    return-void
.end method
