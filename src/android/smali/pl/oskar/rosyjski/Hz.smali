.class public Lpl/oskar/rosyjski/Hz;
.super Ljava/lang/Object;
.source "Hz.java"


# instance fields
.field final a:Landroid/app/Activity;


# direct methods
.method public constructor <init>(Landroid/app/Activity;)V
    .locals 0

    .line 10
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Lpl/oskar/rosyjski/Hz;->a:Landroid/app/Activity;

    return-void
.end method

.method static disp(Landroid/app/Activity;)Landroid/view/Display;
    .locals 0

    .line 12
    invoke-virtual {p0}, Landroid/app/Activity;->getWindowManager()Landroid/view/WindowManager;

    move-result-object p0

    invoke-interface {p0}, Landroid/view/WindowManager;->getDefaultDisplay()Landroid/view/Display;

    move-result-object p0

    return-object p0
.end method

.method static pick(Landroid/view/Display;Z)Landroid/view/Display$Mode;
    .locals 8

    .line 15
    invoke-virtual {p0}, Landroid/view/Display;->getMode()Landroid/view/Display$Mode;

    move-result-object v0

    .line 16
    invoke-virtual {p0}, Landroid/view/Display;->getSupportedModes()[Landroid/view/Display$Mode;

    move-result-object p0

    array-length v1, p0

    const/4 v2, 0x0

    const/4 v3, 0x0

    :goto_0
    if-ge v3, v1, :cond_4

    aget-object v4, p0, v3

    .line 17
    invoke-virtual {v4}, Landroid/view/Display$Mode;->getPhysicalWidth()I

    move-result v5

    invoke-virtual {v0}, Landroid/view/Display$Mode;->getPhysicalWidth()I

    move-result v6

    if-ne v5, v6, :cond_3

    invoke-virtual {v4}, Landroid/view/Display$Mode;->getPhysicalHeight()I

    move-result v5

    invoke-virtual {v0}, Landroid/view/Display$Mode;->getPhysicalHeight()I

    move-result v6

    if-eq v5, v6, :cond_0

    goto :goto_3

    .line 18
    :cond_0
    if-nez v2, :cond_1

    goto :goto_2

    .line 19
    :cond_1
    if-eqz p1, :cond_2

    invoke-virtual {v4}, Landroid/view/Display$Mode;->getRefreshRate()F

    move-result v5

    invoke-virtual {v2}, Landroid/view/Display$Mode;->getRefreshRate()F

    move-result v6

    cmpl-float v5, v5, v6

    if-lez v5, :cond_3

    goto :goto_1

    .line 20
    :cond_2
    invoke-virtual {v4}, Landroid/view/Display$Mode;->getRefreshRate()F

    move-result v5

    const/high16 v6, 0x42700000    # 60.0f

    sub-float/2addr v5, v6

    invoke-static {v5}, Ljava/lang/Math;->abs(F)F

    move-result v5

    invoke-virtual {v2}, Landroid/view/Display$Mode;->getRefreshRate()F

    move-result v7

    sub-float/2addr v7, v6

    invoke-static {v7}, Ljava/lang/Math;->abs(F)F

    move-result v6

    cmpg-float v5, v5, v6

    if-gez v5, :cond_3

    :goto_1
    nop

    .line 16
    :goto_2
    move-object v2, v4

    :cond_3
    :goto_3
    add-int/lit8 v3, v3, 0x1

    goto :goto_0

    .line 22
    :cond_4
    if-nez v2, :cond_5

    goto :goto_4

    :cond_5
    move-object v0, v2

    :goto_4
    return-object v0
.end method


# virtual methods
.method public max()I
    .locals 2
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 38
    :try_start_0
    iget-object v0, p0, Lpl/oskar/rosyjski/Hz;->a:Landroid/app/Activity;

    invoke-static {v0}, Lpl/oskar/rosyjski/Hz;->disp(Landroid/app/Activity;)Landroid/view/Display;

    move-result-object v0

    const/4 v1, 0x1

    invoke-static {v0, v1}, Lpl/oskar/rosyjski/Hz;->pick(Landroid/view/Display;Z)Landroid/view/Display$Mode;

    move-result-object v0

    invoke-virtual {v0}, Landroid/view/Display$Mode;->getRefreshRate()F

    move-result v0

    invoke-static {v0}, Ljava/lang/Math;->round(F)I

    move-result v0
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_0

    return v0

    :catchall_0
    move-exception v0

    const/16 v0, 0x3c

    return v0
.end method

.method public now()I
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 40
    :try_start_0
    iget-object v0, p0, Lpl/oskar/rosyjski/Hz;->a:Landroid/app/Activity;

    invoke-static {v0}, Lpl/oskar/rosyjski/Hz;->disp(Landroid/app/Activity;)Landroid/view/Display;

    move-result-object v0

    invoke-virtual {v0}, Landroid/view/Display;->getRefreshRate()F

    move-result v0

    invoke-static {v0}, Ljava/lang/Math;->round(F)I

    move-result v0
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_0

    return v0

    :catchall_0
    move-exception v0

    const/16 v0, 0x3c

    return v0
.end method

.method public set(Z)V
    .locals 2
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 26
    iget-object v0, p0, Lpl/oskar/rosyjski/Hz;->a:Landroid/app/Activity;

    new-instance v1, Lpl/oskar/rosyjski/Hz$1;

    invoke-direct {v1, p0, p1}, Lpl/oskar/rosyjski/Hz$1;-><init>(Lpl/oskar/rosyjski/Hz;Z)V

    invoke-virtual {v0, v1}, Landroid/app/Activity;->runOnUiThread(Ljava/lang/Runnable;)V

    .line 36
    return-void
.end method
