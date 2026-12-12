.class public Lpl/oskar/rosyjski/Pick;
.super Ljava/lang/Object;
.source "Pick.java"


# static fields
.field static volatile outBytes:[B

.field static volatile outMime:Ljava/lang/String;

.field static volatile outName:Ljava/lang/String;

.field static volatile res:Ljava/lang/String;

.field static volatile st:I


# instance fields
.field final a:Landroid/app/Activity;


# direct methods
.method static constructor <clinit>()V
    .locals 1

    .line 14
    const/4 v0, 0x0

    sput v0, Lpl/oskar/rosyjski/Pick;->st:I

    .line 15
    const/4 v0, 0x0

    sput-object v0, Lpl/oskar/rosyjski/Pick;->res:Ljava/lang/String;

    sput-object v0, Lpl/oskar/rosyjski/Pick;->outName:Ljava/lang/String;

    sput-object v0, Lpl/oskar/rosyjski/Pick;->outMime:Ljava/lang/String;

    .line 16
    sput-object v0, Lpl/oskar/rosyjski/Pick;->outBytes:[B

    return-void
.end method

.method public constructor <init>(Landroid/app/Activity;)V
    .locals 0

    .line 19
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Lpl/oskar/rosyjski/Pick;->a:Landroid/app/Activity;

    return-void
.end method

.method static process([B)V
    .locals 8

    .line 49
    const/4 v0, 0x3

    :try_start_0
    new-instance v1, Landroid/graphics/BitmapFactory$Options;

    invoke-direct {v1}, Landroid/graphics/BitmapFactory$Options;-><init>()V

    .line 50
    const/4 v2, 0x1

    iput-boolean v2, v1, Landroid/graphics/BitmapFactory$Options;->inJustDecodeBounds:Z

    .line 51
    array-length v3, p0

    const/4 v4, 0x0

    invoke-static {p0, v4, v3, v1}, Landroid/graphics/BitmapFactory;->decodeByteArray([BIILandroid/graphics/BitmapFactory$Options;)Landroid/graphics/Bitmap;

    .line 52
    iget v3, v1, Landroid/graphics/BitmapFactory$Options;->outWidth:I

    iget v1, v1, Landroid/graphics/BitmapFactory$Options;->outHeight:I

    invoke-static {v3, v1}, Ljava/lang/Math;->max(II)I

    move-result v1

    .line 53
    if-gtz v1, :cond_0

    sput v0, Lpl/oskar/rosyjski/Pick;->st:I

    return-void

    :cond_0
    const/4 v3, 0x1

    .line 54
    :goto_0
    mul-int/lit8 v5, v3, 0x2

    div-int v6, v1, v5

    const/16 v7, 0x44c

    if-lt v6, v7, :cond_1

    move v3, v5

    goto :goto_0

    .line 55
    :cond_1
    new-instance v1, Landroid/graphics/BitmapFactory$Options;

    invoke-direct {v1}, Landroid/graphics/BitmapFactory$Options;-><init>()V

    .line 56
    iput v3, v1, Landroid/graphics/BitmapFactory$Options;->inSampleSize:I

    .line 57
    array-length v3, p0

    invoke-static {p0, v4, v3, v1}, Landroid/graphics/BitmapFactory;->decodeByteArray([BIILandroid/graphics/BitmapFactory$Options;)Landroid/graphics/Bitmap;

    move-result-object v1

    .line 58
    if-nez v1, :cond_2

    sput v0, Lpl/oskar/rosyjski/Pick;->st:I
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_1

    return-void

    .line 59
    :cond_2
    nop

    .line 61
    :try_start_1
    new-instance v3, Landroid/media/ExifInterface;

    new-instance v5, Ljava/io/ByteArrayInputStream;

    invoke-direct {v5, p0}, Ljava/io/ByteArrayInputStream;-><init>([B)V

    invoke-direct {v3, v5}, Landroid/media/ExifInterface;-><init>(Ljava/io/InputStream;)V

    const-string p0, "Orientation"

    invoke-virtual {v3, p0, v2}, Landroid/media/ExifInterface;->getAttributeInt(Ljava/lang/String;I)I

    move-result p0
    :try_end_1
    .catchall {:try_start_1 .. :try_end_1} :catchall_0

    .line 62
    const/4 v3, 0x6

    if-ne p0, v3, :cond_3

    const/16 v4, 0x5a

    goto :goto_1

    .line 63
    :cond_3
    if-ne p0, v0, :cond_4

    const/16 v4, 0xb4

    goto :goto_1

    .line 64
    :cond_4
    const/16 v3, 0x8

    if-ne p0, v3, :cond_5

    const/16 v4, 0x10e

    goto :goto_1

    .line 65
    :catchall_0
    move-exception p0

    :cond_5
    :goto_1
    nop

    .line 66
    :try_start_2
    invoke-virtual {v1}, Landroid/graphics/Bitmap;->getWidth()I

    move-result p0

    invoke-virtual {v1}, Landroid/graphics/Bitmap;->getHeight()I

    move-result v3

    .line 67
    invoke-static {p0, v3}, Ljava/lang/Math;->max(II)I

    move-result v5

    int-to-float v5, v5

    const v6, 0x44898000    # 1100.0f

    div-float/2addr v6, v5

    const/high16 v5, 0x3f800000    # 1.0f

    invoke-static {v5, v6}, Ljava/lang/Math;->min(FF)F

    move-result v6

    .line 68
    cmpg-float v5, v6, v5

    if-gez v5, :cond_6

    int-to-float p0, p0

    mul-float p0, p0, v6

    invoke-static {p0}, Ljava/lang/Math;->round(F)I

    move-result p0

    invoke-static {v2, p0}, Ljava/lang/Math;->max(II)I

    move-result p0

    int-to-float v3, v3

    mul-float v3, v3, v6

    invoke-static {v3}, Ljava/lang/Math;->round(F)I

    move-result v3

    invoke-static {v2, v3}, Ljava/lang/Math;->max(II)I

    move-result v3

    invoke-static {v1, p0, v3, v2}, Landroid/graphics/Bitmap;->createScaledBitmap(Landroid/graphics/Bitmap;IIZ)Landroid/graphics/Bitmap;

    move-result-object p0

    if-eq p0, v1, :cond_7

    invoke-virtual {v1}, Landroid/graphics/Bitmap;->recycle()V

    goto :goto_2

    :cond_6
    move-object p0, v1

    .line 69
    :cond_7
    :goto_2
    if-eqz v4, :cond_9

    new-instance v6, Landroid/graphics/Matrix;

    invoke-direct {v6}, Landroid/graphics/Matrix;-><init>()V

    int-to-float v1, v4

    invoke-virtual {v6, v1}, Landroid/graphics/Matrix;->postRotate(F)Z

    invoke-virtual {p0}, Landroid/graphics/Bitmap;->getWidth()I

    move-result v4

    invoke-virtual {p0}, Landroid/graphics/Bitmap;->getHeight()I

    move-result v5

    const/4 v7, 0x1

    const/4 v2, 0x0

    const/4 v3, 0x0

    move-object v1, p0

    invoke-static/range {v1 .. v7}, Landroid/graphics/Bitmap;->createBitmap(Landroid/graphics/Bitmap;IIIILandroid/graphics/Matrix;Z)Landroid/graphics/Bitmap;

    move-result-object v1

    if-eq v1, p0, :cond_8

    invoke-virtual {p0}, Landroid/graphics/Bitmap;->recycle()V

    :cond_8
    move-object p0, v1

    .line 70
    :cond_9
    new-instance v1, Ljava/io/ByteArrayOutputStream;

    invoke-direct {v1}, Ljava/io/ByteArrayOutputStream;-><init>()V

    .line 71
    sget-object v2, Landroid/graphics/Bitmap$CompressFormat;->JPEG:Landroid/graphics/Bitmap$CompressFormat;

    const/16 v3, 0x52

    invoke-virtual {p0, v2, v3, v1}, Landroid/graphics/Bitmap;->compress(Landroid/graphics/Bitmap$CompressFormat;ILjava/io/OutputStream;)Z

    .line 72
    invoke-virtual {p0}, Landroid/graphics/Bitmap;->recycle()V

    .line 73
    new-instance p0, Ljava/lang/StringBuilder;

    invoke-direct {p0}, Ljava/lang/StringBuilder;-><init>()V

    const-string v2, "data:image/jpeg;base64,"

    invoke-virtual {p0, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object p0

    invoke-virtual {v1}, Ljava/io/ByteArrayOutputStream;->toByteArray()[B

    move-result-object v1

    const/4 v2, 0x2

    invoke-static {v1, v2}, Landroid/util/Base64;->encodeToString([BI)Ljava/lang/String;

    move-result-object v1

    invoke-virtual {p0, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object p0

    invoke-virtual {p0}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object p0

    sput-object p0, Lpl/oskar/rosyjski/Pick;->res:Ljava/lang/String;

    .line 74
    sput v2, Lpl/oskar/rosyjski/Pick;->st:I
    :try_end_2
    .catchall {:try_start_2 .. :try_end_2} :catchall_1

    .line 75
    goto :goto_3

    :catchall_1
    move-exception p0

    sput v0, Lpl/oskar/rosyjski/Pick;->st:I

    .line 76
    :goto_3
    return-void
.end method


# virtual methods
.method go(Ljava/lang/String;)V
    .locals 2

    .line 33
    const/4 v0, 0x1

    sput v0, Lpl/oskar/rosyjski/Pick;->st:I

    const/4 v0, 0x0

    sput-object v0, Lpl/oskar/rosyjski/Pick;->res:Ljava/lang/String;

    .line 34
    iget-object v0, p0, Lpl/oskar/rosyjski/Pick;->a:Landroid/app/Activity;

    new-instance v1, Lpl/oskar/rosyjski/Pick$1;

    invoke-direct {v1, p0, p1}, Lpl/oskar/rosyjski/Pick$1;-><init>(Lpl/oskar/rosyjski/Pick;Ljava/lang/String;)V

    invoke-virtual {v0, v1}, Landroid/app/Activity;->runOnUiThread(Ljava/lang/Runnable;)V

    .line 42
    return-void
.end method

.method public pick()V
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 21
    const-string v0, "img"

    invoke-virtual {p0, v0}, Lpl/oskar/rosyjski/Pick;->go(Ljava/lang/String;)V

    return-void
.end method

.method public pickFile()V
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 22
    const-string v0, "open"

    invoke-virtual {p0, v0}, Lpl/oskar/rosyjski/Pick;->go(Ljava/lang/String;)V

    return-void
.end method

.method save(Ljava/lang/String;Ljava/lang/String;[B)V
    .locals 0

    .line 30
    sput-object p1, Lpl/oskar/rosyjski/Pick;->outName:Ljava/lang/String;

    sput-object p2, Lpl/oskar/rosyjski/Pick;->outMime:Ljava/lang/String;

    sput-object p3, Lpl/oskar/rosyjski/Pick;->outBytes:[B

    const-string p1, "save"

    invoke-virtual {p0, p1}, Lpl/oskar/rosyjski/Pick;->go(Ljava/lang/String;)V

    return-void
.end method

.method public saveData(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 28
    const/16 v0, 0x2c

    :try_start_0
    invoke-virtual {p3, v0}, Ljava/lang/String;->indexOf(I)I

    move-result v0

    if-ltz v0, :cond_0

    add-int/lit8 v0, v0, 0x1

    invoke-virtual {p3, v0}, Ljava/lang/String;->substring(I)Ljava/lang/String;

    move-result-object p3

    :cond_0
    const/4 v0, 0x0

    invoke-static {p3, v0}, Landroid/util/Base64;->decode(Ljava/lang/String;I)[B

    move-result-object p3

    invoke-virtual {p0, p1, p2, p3}, Lpl/oskar/rosyjski/Pick;->save(Ljava/lang/String;Ljava/lang/String;[B)V
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_0

    goto :goto_0

    :catchall_0
    move-exception p1

    const/4 p1, 0x3

    sput p1, Lpl/oskar/rosyjski/Pick;->st:I

    .line 29
    :goto_0
    return-void
.end method

.method public saveFile(Ljava/lang/String;Ljava/lang/String;)V
    .locals 2
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 24
    :try_start_0
    const-string v0, "application/json"

    const-string v1, "UTF-8"

    invoke-virtual {p2, v1}, Ljava/lang/String;->getBytes(Ljava/lang/String;)[B

    move-result-object p2

    invoke-virtual {p0, p1, v0, p2}, Lpl/oskar/rosyjski/Pick;->save(Ljava/lang/String;Ljava/lang/String;[B)V
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_0

    goto :goto_0

    :catchall_0
    move-exception p1

    const/4 p1, 0x3

    sput p1, Lpl/oskar/rosyjski/Pick;->st:I

    .line 25
    :goto_0
    return-void
.end method

.method public state()I
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 43
    sget v0, Lpl/oskar/rosyjski/Pick;->st:I

    return v0
.end method

.method public take()Ljava/lang/String;
    .locals 2
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 44
    sget-object v0, Lpl/oskar/rosyjski/Pick;->res:Ljava/lang/String;

    const/4 v1, 0x0

    sput-object v1, Lpl/oskar/rosyjski/Pick;->res:Ljava/lang/String;

    const/4 v1, 0x0

    sput v1, Lpl/oskar/rosyjski/Pick;->st:I

    if-nez v0, :cond_0

    const-string v0, ""

    :cond_0
    return-object v0
.end method

# 10.8: plik kopii poza aplikacją – utworzenie (keep), połączenie z istniejącym (link), zapis, odczyt, nazwa, odłączenie
.method public keep(Ljava/lang/String;Ljava/lang/String;)V
    .locals 2
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    :try_start_0
    sput-object p1, Lpl/oskar/rosyjski/Pick;->outName:Ljava/lang/String;
    const-string v0, "application/json"
    sput-object v0, Lpl/oskar/rosyjski/Pick;->outMime:Ljava/lang/String;
    const-string v0, "UTF-8"
    invoke-virtual {p2, v0}, Ljava/lang/String;->getBytes(Ljava/lang/String;)[B
    move-result-object v1
    sput-object v1, Lpl/oskar/rosyjski/Pick;->outBytes:[B
    const-string v0, "keep"
    invoke-virtual {p0, v0}, Lpl/oskar/rosyjski/Pick;->go(Ljava/lang/String;)V
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_0
    goto :goto_0
    :catchall_0
    move-exception v0
    const/4 v0, 0x3
    sput v0, Lpl/oskar/rosyjski/Pick;->st:I
    :goto_0
    return-void
.end method

.method public link()V
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    const-string v0, "link"
    invoke-virtual {p0, v0}, Lpl/oskar/rosyjski/Pick;->go(Ljava/lang/String;)V
    return-void
.end method

.method prefs()Landroid/content/SharedPreferences;
    .locals 3

    iget-object v0, p0, Lpl/oskar/rosyjski/Pick;->a:Landroid/app/Activity;
    const-string v1, "pick"
    const/4 v2, 0x0
    invoke-virtual {v0, v1, v2}, Landroid/app/Activity;->getSharedPreferences(Ljava/lang/String;I)Landroid/content/SharedPreferences;
    move-result-object v0
    return-object v0
.end method

.method keepUri()Landroid/net/Uri;
    .locals 3

    invoke-virtual {p0}, Lpl/oskar/rosyjski/Pick;->prefs()Landroid/content/SharedPreferences;
    move-result-object v0
    const-string v1, "keep"
    const/4 v2, 0x0
    invoke-interface {v0, v1, v2}, Landroid/content/SharedPreferences;->getString(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
    move-result-object v0
    if-nez v0, :cond_0
    return-object v2
    :cond_0
    invoke-static {v0}, Landroid/net/Uri;->parse(Ljava/lang/String;)Landroid/net/Uri;
    move-result-object v0
    return-object v0
.end method

.method public keepWrite(Ljava/lang/String;)I
    .locals 4
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    invoke-virtual {p0}, Lpl/oskar/rosyjski/Pick;->keepUri()Landroid/net/Uri;
    move-result-object v0
    if-nez v0, :cond_0
    const/4 v0, 0x0
    return v0
    :cond_0
    :try_start_0
    iget-object v1, p0, Lpl/oskar/rosyjski/Pick;->a:Landroid/app/Activity;
    invoke-virtual {v1}, Landroid/app/Activity;->getContentResolver()Landroid/content/ContentResolver;
    move-result-object v1
    const-string v2, "wt"
    invoke-virtual {v1, v0, v2}, Landroid/content/ContentResolver;->openOutputStream(Landroid/net/Uri;Ljava/lang/String;)Ljava/io/OutputStream;
    move-result-object v1
    const-string v2, "UTF-8"
    invoke-virtual {p1, v2}, Ljava/lang/String;->getBytes(Ljava/lang/String;)[B
    move-result-object v2
    invoke-virtual {v1, v2}, Ljava/io/OutputStream;->write([B)V
    invoke-virtual {v1}, Ljava/io/OutputStream;->close()V
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_0
    const/4 v0, 0x1
    return v0
    :catchall_0
    move-exception v0
    const/4 v0, -0x1
    return v0
.end method

.method public keepRead()Ljava/lang/String;
    .locals 6
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    const-string v5, ""
    invoke-virtual {p0}, Lpl/oskar/rosyjski/Pick;->keepUri()Landroid/net/Uri;
    move-result-object v0
    if-nez v0, :cond_0
    return-object v5
    :cond_0
    :try_start_0
    iget-object v1, p0, Lpl/oskar/rosyjski/Pick;->a:Landroid/app/Activity;
    invoke-virtual {v1}, Landroid/app/Activity;->getContentResolver()Landroid/content/ContentResolver;
    move-result-object v1
    invoke-virtual {v1, v0}, Landroid/content/ContentResolver;->openInputStream(Landroid/net/Uri;)Ljava/io/InputStream;
    move-result-object v0
    new-instance v1, Ljava/io/ByteArrayOutputStream;
    invoke-direct {v1}, Ljava/io/ByteArrayOutputStream;-><init>()V
    const/high16 v2, 0x10000
    new-array v2, v2, [B
    :loop
    invoke-virtual {v0, v2}, Ljava/io/InputStream;->read([B)I
    move-result v3
    if-lez v3, :done
    const/4 v4, 0x0
    invoke-virtual {v1, v2, v4, v3}, Ljava/io/ByteArrayOutputStream;->write([BII)V
    goto :loop
    :done
    invoke-virtual {v0}, Ljava/io/InputStream;->close()V
    invoke-virtual {v1}, Ljava/io/ByteArrayOutputStream;->toByteArray()[B
    move-result-object v1
    new-instance v0, Ljava/lang/String;
    const-string v2, "UTF-8"
    invoke-direct {v0, v1, v2}, Ljava/lang/String;-><init>([BLjava/lang/String;)V
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_0
    return-object v0
    :catchall_0
    move-exception v0
    return-object v5
.end method

.method public keepName()Ljava/lang/String;
    .locals 2
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    const-string v1, ""
    invoke-virtual {p0}, Lpl/oskar/rosyjski/Pick;->keepUri()Landroid/net/Uri;
    move-result-object v0
    if-nez v0, :cond_0
    return-object v1
    :cond_0
    invoke-virtual {v0}, Landroid/net/Uri;->getLastPathSegment()Ljava/lang/String;
    move-result-object v0
    if-nez v0, :cond_1
    return-object v1
    :cond_1
    return-object v0
.end method

.method public keepClear()V
    .locals 4
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    invoke-virtual {p0}, Lpl/oskar/rosyjski/Pick;->keepUri()Landroid/net/Uri;
    move-result-object v0
    if-eqz v0, :cond_0
    :try_start_0
    iget-object v1, p0, Lpl/oskar/rosyjski/Pick;->a:Landroid/app/Activity;
    invoke-virtual {v1}, Landroid/app/Activity;->getContentResolver()Landroid/content/ContentResolver;
    move-result-object v1
    const/4 v2, 0x3
    invoke-virtual {v1, v0, v2}, Landroid/content/ContentResolver;->releasePersistableUriPermission(Landroid/net/Uri;I)V
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_0
    :catchall_0
    :cond_0
    invoke-virtual {p0}, Lpl/oskar/rosyjski/Pick;->prefs()Landroid/content/SharedPreferences;
    move-result-object v0
    invoke-interface {v0}, Landroid/content/SharedPreferences;->edit()Landroid/content/SharedPreferences$Editor;
    move-result-object v0
    const-string v1, "keep"
    invoke-interface {v0, v1}, Landroid/content/SharedPreferences$Editor;->remove(Ljava/lang/String;)Landroid/content/SharedPreferences$Editor;
    move-result-object v0
    invoke-interface {v0}, Landroid/content/SharedPreferences$Editor;->commit()Z
    return-void
.end method
