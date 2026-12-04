.class public Lpl/oskar/rosyjski/PickActivity;
.super Landroid/app/Activity;
.source "PickActivity.java"


# instance fields
.field m:Ljava/lang/String;


# direct methods
.method public constructor <init>()V
    .locals 1

    .line 11
    invoke-direct {p0}, Landroid/app/Activity;-><init>()V

    .line 12
    const-string v0, "img"

    iput-object v0, p0, Lpl/oskar/rosyjski/PickActivity;->m:Ljava/lang/String;

    return-void
.end method


# virtual methods
.method end()V
    .locals 1

    .line 39
    invoke-virtual {p0}, Lpl/oskar/rosyjski/PickActivity;->finish()V

    const/4 v0, 0x0

    invoke-virtual {p0, v0, v0}, Lpl/oskar/rosyjski/PickActivity;->overridePendingTransition(II)V

    return-void
.end method

.method intent(Z)Landroid/content/Intent;
    .locals 4

    .line 29
    iget-object v0, p0, Lpl/oskar/rosyjski/PickActivity;->m:Ljava/lang/String;

    const-string v1, "save"

    invoke-virtual {v0, v1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v0

    const-string v1, "android.intent.category.OPENABLE"

    if-eqz v0, :cond_2

    .line 30
    new-instance p1, Landroid/content/Intent;

    const-string v0, "android.intent.action.CREATE_DOCUMENT"

    invoke-direct {p1, v0}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V

    invoke-virtual {p1, v1}, Landroid/content/Intent;->addCategory(Ljava/lang/String;)Landroid/content/Intent;

    sget-object v0, Lpl/oskar/rosyjski/Pick;->outMime:Ljava/lang/String;

    if-nez v0, :cond_0

    const-string v0, "application/octet-stream"

    goto :goto_0

    :cond_0
    sget-object v0, Lpl/oskar/rosyjski/Pick;->outMime:Ljava/lang/String;

    :goto_0
    invoke-virtual {p1, v0}, Landroid/content/Intent;->setType(Ljava/lang/String;)Landroid/content/Intent;

    .line 31
    sget-object v0, Lpl/oskar/rosyjski/Pick;->outName:Ljava/lang/String;

    if-nez v0, :cond_1

    const-string v0, "slovo.json"

    goto :goto_1

    :cond_1
    sget-object v0, Lpl/oskar/rosyjski/Pick;->outName:Ljava/lang/String;

    :goto_1
    const-string v1, "android.intent.extra.TITLE"

    invoke-virtual {p1, v1, v0}, Landroid/content/Intent;->putExtra(Ljava/lang/String;Ljava/lang/String;)Landroid/content/Intent;

    goto :goto_2

    .line 32
    :cond_2
    iget-object v0, p0, Lpl/oskar/rosyjski/PickActivity;->m:Ljava/lang/String;

    const-string v2, "open"

    invoke-virtual {v0, v2}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v0

    const-string v2, "android.intent.action.GET_CONTENT"

    if-eqz v0, :cond_4

    .line 33
    new-instance v0, Landroid/content/Intent;

    if-eqz p1, :cond_3

    const-string v2, "android.intent.action.OPEN_DOCUMENT"

    :cond_3
    invoke-direct {v0, v2}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V

    invoke-virtual {v0, v1}, Landroid/content/Intent;->addCategory(Ljava/lang/String;)Landroid/content/Intent;

    const-string p1, "*/*"

    invoke-virtual {v0, p1}, Landroid/content/Intent;->setType(Ljava/lang/String;)Landroid/content/Intent;

    move-object p1, v0

    goto :goto_2

    .line 34
    :cond_4
    if-eqz p1, :cond_5

    sget v0, Landroid/os/Build$VERSION;->SDK_INT:I

    const/16 v3, 0x21

    if-lt v0, v3, :cond_5

    new-instance p1, Landroid/content/Intent;

    const-string v0, "android.provider.action.PICK_IMAGES"

    invoke-direct {p1, v0}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V

    goto :goto_2

    .line 35
    :cond_5
    new-instance v0, Landroid/content/Intent;

    invoke-direct {v0, v2}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V

    const-string v2, "image/*"

    invoke-virtual {v0, v2}, Landroid/content/Intent;->setType(Ljava/lang/String;)Landroid/content/Intent;

    if-eqz p1, :cond_6

    invoke-virtual {v0, v1}, Landroid/content/Intent;->addCategory(Ljava/lang/String;)Landroid/content/Intent;

    .line 36
    :cond_6
    move-object p1, v0

    :goto_2
    return-object p1
.end method

.method protected onActivityResult(IILandroid/content/Intent;)V
    .locals 4

    .line 42
    const/4 p1, -0x1

    const/4 v0, 0x0

    if-ne p2, p1, :cond_0

    if-eqz p3, :cond_0

    invoke-virtual {p3}, Landroid/content/Intent;->getData()Landroid/net/Uri;

    move-result-object p1

    goto :goto_0

    :cond_0
    move-object p1, v0

    .line 43
    :goto_0
    const/4 p2, 0x3

    if-nez p1, :cond_1

    sput p2, Lpl/oskar/rosyjski/Pick;->st:I

    invoke-virtual {p0}, Lpl/oskar/rosyjski/PickActivity;->end()V

    return-void

    .line 45
    :cond_1
    :try_start_0
    iget-object p3, p0, Lpl/oskar/rosyjski/PickActivity;->m:Ljava/lang/String;

    const-string v1, "save"

    invoke-virtual {p3, v1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result p3

    const/4 v1, 0x2

    const/4 v2, 0x0

    if-eqz p3, :cond_3

    .line 46
    invoke-virtual {p0}, Lpl/oskar/rosyjski/PickActivity;->getContentResolver()Landroid/content/ContentResolver;

    move-result-object p3

    invoke-virtual {p3, p1}, Landroid/content/ContentResolver;->openOutputStream(Landroid/net/Uri;)Ljava/io/OutputStream;

    move-result-object p1

    .line 47
    sget-object p3, Lpl/oskar/rosyjski/Pick;->outBytes:[B

    if-nez p3, :cond_2

    new-array p3, v2, [B

    goto :goto_1

    :cond_2
    sget-object p3, Lpl/oskar/rosyjski/Pick;->outBytes:[B

    :goto_1
    invoke-virtual {p1, p3}, Ljava/io/OutputStream;->write([B)V

    .line 48
    invoke-virtual {p1}, Ljava/io/OutputStream;->close()V

    .line 49
    sput-object v0, Lpl/oskar/rosyjski/Pick;->outBytes:[B

    const-string p1, "ok"

    sput-object p1, Lpl/oskar/rosyjski/Pick;->res:Ljava/lang/String;

    sput v1, Lpl/oskar/rosyjski/Pick;->st:I

    .line 50
    goto :goto_3

    .line 51
    :cond_3
    invoke-virtual {p0}, Lpl/oskar/rosyjski/PickActivity;->getContentResolver()Landroid/content/ContentResolver;

    move-result-object p3

    invoke-virtual {p3, p1}, Landroid/content/ContentResolver;->openInputStream(Landroid/net/Uri;)Ljava/io/InputStream;

    move-result-object p1

    .line 52
    new-instance p3, Ljava/io/ByteArrayOutputStream;

    invoke-direct {p3}, Ljava/io/ByteArrayOutputStream;-><init>()V

    .line 53
    const/high16 v0, 0x10000

    new-array v0, v0, [B

    .line 54
    :goto_2
    invoke-virtual {p1, v0}, Ljava/io/InputStream;->read([B)I

    move-result v3

    if-lez v3, :cond_4

    invoke-virtual {p3, v0, v2, v3}, Ljava/io/ByteArrayOutputStream;->write([BII)V

    goto :goto_2

    .line 55
    :cond_4
    invoke-virtual {p1}, Ljava/io/InputStream;->close()V

    .line 56
    invoke-virtual {p3}, Ljava/io/ByteArrayOutputStream;->toByteArray()[B

    move-result-object p1

    .line 57
    iget-object p3, p0, Lpl/oskar/rosyjski/PickActivity;->m:Ljava/lang/String;

    const-string v0, "open"

    invoke-virtual {p3, v0}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result p3

    if-eqz p3, :cond_5

    new-instance p3, Ljava/lang/String;

    const-string v0, "UTF-8"

    invoke-direct {p3, p1, v0}, Ljava/lang/String;-><init>([BLjava/lang/String;)V

    sput-object p3, Lpl/oskar/rosyjski/Pick;->res:Ljava/lang/String;

    sput v1, Lpl/oskar/rosyjski/Pick;->st:I

    goto :goto_3

    .line 58
    :cond_5
    new-instance p3, Ljava/lang/Thread;

    new-instance v0, Lpl/oskar/rosyjski/PickActivity$1;

    invoke-direct {v0, p0, p1}, Lpl/oskar/rosyjski/PickActivity$1;-><init>(Lpl/oskar/rosyjski/PickActivity;[B)V

    invoke-direct {p3, v0}, Ljava/lang/Thread;-><init>(Ljava/lang/Runnable;)V

    invoke-virtual {p3}, Ljava/lang/Thread;->start()V
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_0

    .line 60
    :goto_3
    goto :goto_4

    :catchall_0
    move-exception p1

    sput p2, Lpl/oskar/rosyjski/Pick;->st:I

    .line 61
    :goto_4
    invoke-virtual {p0}, Lpl/oskar/rosyjski/PickActivity;->end()V

    .line 62
    return-void
.end method

.method protected onCreate(Landroid/os/Bundle;)V
    .locals 2

    .line 15
    invoke-super {p0, p1}, Landroid/app/Activity;->onCreate(Landroid/os/Bundle;)V

    .line 16
    invoke-virtual {p0}, Lpl/oskar/rosyjski/PickActivity;->getIntent()Landroid/content/Intent;

    move-result-object v0

    .line 17
    if-nez v0, :cond_0

    const/4 v0, 0x0

    goto :goto_0

    :cond_0
    const-string v1, "m"

    invoke-virtual {v0, v1}, Landroid/content/Intent;->getStringExtra(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    .line 18
    :goto_0
    if-eqz v0, :cond_1

    iput-object v0, p0, Lpl/oskar/rosyjski/PickActivity;->m:Ljava/lang/String;

    .line 19
    :cond_1
    if-eqz p1, :cond_2

    return-void

    .line 20
    :cond_2
    const/4 p1, 0x1

    const/4 v0, 0x7

    :try_start_0
    invoke-virtual {p0, p1}, Lpl/oskar/rosyjski/PickActivity;->intent(Z)Landroid/content/Intent;

    move-result-object p1

    invoke-virtual {p0, p1, v0}, Lpl/oskar/rosyjski/PickActivity;->startActivityForResult(Landroid/content/Intent;I)V
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_0

    .line 24
    goto :goto_1

    .line 21
    :catchall_0
    move-exception p1

    .line 22
    const/4 p1, 0x0

    :try_start_1
    invoke-virtual {p0, p1}, Lpl/oskar/rosyjski/PickActivity;->intent(Z)Landroid/content/Intent;

    move-result-object p1

    invoke-virtual {p0, p1, v0}, Lpl/oskar/rosyjski/PickActivity;->startActivityForResult(Landroid/content/Intent;I)V
    :try_end_1
    .catchall {:try_start_1 .. :try_end_1} :catchall_1

    .line 23
    goto :goto_1

    :catchall_1
    move-exception p1

    const/4 p1, 0x3

    sput p1, Lpl/oskar/rosyjski/Pick;->st:I

    invoke-virtual {p0}, Lpl/oskar/rosyjski/PickActivity;->end()V

    .line 25
    :goto_1
    return-void
.end method
