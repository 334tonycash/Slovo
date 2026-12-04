.class public Lpl/oskar/rosyjski/Sync;
.super Ljava/lang/Object;
.source "Sync.java"


# static fields
.field static final AUTH:Ljava/lang/String; = "https://accounts.google.com/o/oauth2/v2/auth"

.field static final PREF:Ljava/lang/String; = "slovo_sync"

.field static final SCOPE:Ljava/lang/String; = "https://www.googleapis.com/auth/drive.appdata"

.field static final TOKEN:Ljava/lang/String; = "https://oauth2.googleapis.com/token"

.field static acc:Ljava/lang/String;

.field static accExp:J

.field static volatile res:Ljava/lang/String;

.field static volatile st:I


# instance fields
.field final a:Landroid/app/Activity;


# direct methods
.method static constructor <clinit>()V
    .locals 2

    .line 22
    const/4 v0, 0x0

    sput v0, Lpl/oskar/rosyjski/Sync;->st:I

    .line 23
    const/4 v0, 0x0

    sput-object v0, Lpl/oskar/rosyjski/Sync;->res:Ljava/lang/String;

    .line 24
    sput-object v0, Lpl/oskar/rosyjski/Sync;->acc:Ljava/lang/String;

    .line 25
    const-wide/16 v0, 0x0

    sput-wide v0, Lpl/oskar/rosyjski/Sync;->accExp:J

    return-void
.end method

.method public constructor <init>(Landroid/app/Activity;)V
    .locals 0

    .line 28
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Lpl/oskar/rosyjski/Sync;->a:Landroid/app/Activity;

    return-void
.end method

.method static b64([B)Ljava/lang/String;
    .locals 1

    .line 37
    const/16 v0, 0xb

    invoke-static {p0, v0}, Landroid/util/Base64;->encodeToString([BI)Ljava/lang/String;

    move-result-object p0

    return-object p0
.end method

.method static enc(Ljava/lang/String;)Ljava/lang/String;
    .locals 1

    .line 38
    :try_start_0
    const-string v0, "UTF-8"

    invoke-static {p0, v0}, Ljava/net/URLEncoder;->encode(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object p0
    :try_end_0
    .catch Ljava/lang/Exception; {:try_start_0 .. :try_end_0} :catch_0

    return-object p0

    :catch_0
    move-exception v0

    return-object p0
.end method

.method static post(Ljava/lang/String;Ljava/lang/String;)Lorg/json/JSONObject;
    .locals 2
    .annotation system Ldalvik/annotation/Throws;
        value = {
            Ljava/lang/Exception;
        }
    .end annotation

    .line 106
    new-instance v0, Ljava/net/URL;

    invoke-direct {v0, p0}, Ljava/net/URL;-><init>(Ljava/lang/String;)V

    invoke-virtual {v0}, Ljava/net/URL;->openConnection()Ljava/net/URLConnection;

    move-result-object p0

    check-cast p0, Ljava/net/HttpURLConnection;

    .line 107
    const-string v0, "POST"

    invoke-virtual {p0, v0}, Ljava/net/HttpURLConnection;->setRequestMethod(Ljava/lang/String;)V

    const/4 v0, 0x1

    invoke-virtual {p0, v0}, Ljava/net/HttpURLConnection;->setDoOutput(Z)V

    const/16 v0, 0x3a98

    invoke-virtual {p0, v0}, Ljava/net/HttpURLConnection;->setConnectTimeout(I)V

    const/16 v0, 0x4e20

    invoke-virtual {p0, v0}, Ljava/net/HttpURLConnection;->setReadTimeout(I)V

    .line 108
    const-string v0, "Content-Type"

    const-string v1, "application/x-www-form-urlencoded"

    invoke-virtual {p0, v0, v1}, Ljava/net/HttpURLConnection;->setRequestProperty(Ljava/lang/String;Ljava/lang/String;)V

    .line 109
    invoke-virtual {p0}, Ljava/net/HttpURLConnection;->getOutputStream()Ljava/io/OutputStream;

    move-result-object v0

    const-string v1, "UTF-8"

    invoke-virtual {p1, v1}, Ljava/lang/String;->getBytes(Ljava/lang/String;)[B

    move-result-object p1

    invoke-virtual {v0, p1}, Ljava/io/OutputStream;->write([B)V

    invoke-virtual {v0}, Ljava/io/OutputStream;->close()V

    .line 110
    new-instance p1, Lorg/json/JSONObject;

    invoke-static {p0}, Lpl/oskar/rosyjski/Sync;->read(Ljava/net/HttpURLConnection;)Ljava/lang/String;

    move-result-object p0

    invoke-direct {p1, p0}, Lorg/json/JSONObject;-><init>(Ljava/lang/String;)V

    return-object p1
.end method

.method static read(Ljava/net/HttpURLConnection;)Ljava/lang/String;
    .locals 4
    .annotation system Ldalvik/annotation/Throws;
        value = {
            Ljava/io/IOException;
        }
    .end annotation

    .line 113
    invoke-virtual {p0}, Ljava/net/HttpURLConnection;->getResponseCode()I

    move-result v0

    const/16 v1, 0x190

    if-lt v0, v1, :cond_0

    invoke-virtual {p0}, Ljava/net/HttpURLConnection;->getErrorStream()Ljava/io/InputStream;

    move-result-object p0

    goto :goto_0

    :cond_0
    invoke-virtual {p0}, Ljava/net/HttpURLConnection;->getInputStream()Ljava/io/InputStream;

    move-result-object p0

    .line 114
    :goto_0
    if-nez p0, :cond_1

    const-string p0, ""

    return-object p0

    .line 115
    :cond_1
    new-instance v0, Ljava/io/ByteArrayOutputStream;

    invoke-direct {v0}, Ljava/io/ByteArrayOutputStream;-><init>()V

    const/16 v1, 0x4000

    new-array v1, v1, [B

    .line 116
    :goto_1
    invoke-virtual {p0, v1}, Ljava/io/InputStream;->read([B)I

    move-result v2

    if-lez v2, :cond_2

    const/4 v3, 0x0

    invoke-virtual {v0, v1, v3, v2}, Ljava/io/ByteArrayOutputStream;->write([BII)V

    goto :goto_1

    .line 117
    :cond_2
    invoke-virtual {p0}, Ljava/io/InputStream;->close()V

    .line 118
    const-string p0, "UTF-8"

    invoke-virtual {v0, p0}, Ljava/io/ByteArrayOutputStream;->toString(Ljava/lang/String;)Ljava/lang/String;

    move-result-object p0

    return-object p0
.end method


# virtual methods
.method access()Ljava/lang/String;
    .locals 7
    .annotation system Ldalvik/annotation/Throws;
        value = {
            Ljava/lang/Exception;
        }
    .end annotation

    .line 123
    sget-object v0, Lpl/oskar/rosyjski/Sync;->acc:Ljava/lang/String;

    if-eqz v0, :cond_0

    invoke-static {}, Ljava/lang/System;->currentTimeMillis()J

    move-result-wide v0

    sget-wide v2, Lpl/oskar/rosyjski/Sync;->accExp:J

    const-wide/32 v4, 0xea60

    sub-long/2addr v2, v4

    cmp-long v4, v0, v2

    if-gez v4, :cond_0

    sget-object v0, Lpl/oskar/rosyjski/Sync;->acc:Ljava/lang/String;

    return-object v0

    .line 124
    :cond_0
    invoke-virtual {p0}, Lpl/oskar/rosyjski/Sync;->p()Landroid/content/SharedPreferences;

    move-result-object v0

    const-string v1, "rt"

    const/4 v2, 0x0

    invoke-interface {v0, v1, v2}, Landroid/content/SharedPreferences;->getString(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v1

    if-nez v1, :cond_1

    return-object v2

    .line 125
    :cond_1
    new-instance v3, Ljava/lang/StringBuilder;

    invoke-direct {v3}, Ljava/lang/StringBuilder;-><init>()V

    const-string v4, "refresh_token="

    invoke-virtual {v3, v4}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v3

    invoke-static {v1}, Lpl/oskar/rosyjski/Sync;->enc(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v1

    invoke-virtual {v3, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v1

    const-string v3, "&client_id="

    invoke-virtual {v1, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v1

    const-string v3, "cid"

    const-string v4, ""

    invoke-interface {v0, v3, v4}, Landroid/content/SharedPreferences;->getString(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v3

    invoke-static {v3}, Lpl/oskar/rosyjski/Sync;->enc(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v3

    invoke-virtual {v1, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v1

    const-string v3, "&client_secret="

    invoke-virtual {v1, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v1

    const-string v3, "sec"

    invoke-interface {v0, v3, v4}, Landroid/content/SharedPreferences;->getString(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    invoke-static {v0}, Lpl/oskar/rosyjski/Sync;->enc(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    invoke-virtual {v1, v0}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    const-string v1, "&grant_type=refresh_token"

    invoke-virtual {v0, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    invoke-virtual {v0}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v0

    const-string v1, "https://oauth2.googleapis.com/token"

    invoke-static {v1, v0}, Lpl/oskar/rosyjski/Sync;->post(Ljava/lang/String;Ljava/lang/String;)Lorg/json/JSONObject;

    move-result-object v0

    .line 127
    const-string v1, "access_token"

    invoke-virtual {v0, v1, v2}, Lorg/json/JSONObject;->optString(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v1

    sput-object v1, Lpl/oskar/rosyjski/Sync;->acc:Ljava/lang/String;

    .line 128
    sget-object v1, Lpl/oskar/rosyjski/Sync;->acc:Ljava/lang/String;

    if-eqz v1, :cond_3

    sget-object v1, Lpl/oskar/rosyjski/Sync;->acc:Ljava/lang/String;

    invoke-virtual {v1}, Ljava/lang/String;->length()I

    move-result v1

    if-nez v1, :cond_2

    goto :goto_0

    .line 129
    :cond_2
    invoke-static {}, Ljava/lang/System;->currentTimeMillis()J

    move-result-wide v1

    const-string v3, "expires_in"

    const-wide/16 v4, 0xe10

    invoke-virtual {v0, v3, v4, v5}, Lorg/json/JSONObject;->optLong(Ljava/lang/String;J)J

    move-result-wide v3

    const-wide/16 v5, 0x3e8

    mul-long v3, v3, v5

    add-long/2addr v1, v3

    sput-wide v1, Lpl/oskar/rosyjski/Sync;->accExp:J

    .line 130
    sget-object v0, Lpl/oskar/rosyjski/Sync;->acc:Ljava/lang/String;

    return-object v0

    .line 128
    :cond_3
    :goto_0
    sput-object v2, Lpl/oskar/rosyjski/Sync;->acc:Ljava/lang/String;

    const-string v1, "error"

    invoke-virtual {v0, v1}, Lorg/json/JSONObject;->optString(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    const-string v1, "invalid_grant"

    invoke-virtual {v1, v0}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v0

    if-eqz v0, :cond_4

    invoke-virtual {p0}, Lpl/oskar/rosyjski/Sync;->logout()V

    :cond_4
    return-object v2
.end method

.method done(Ljava/lang/String;)V
    .locals 0

    .line 40
    sput-object p1, Lpl/oskar/rosyjski/Sync;->res:Ljava/lang/String;

    const/4 p1, 0x2

    sput p1, Lpl/oskar/rosyjski/Sync;->st:I

    return-void
.end method

.method fail(Ljava/lang/String;)V
    .locals 0

    .line 41
    sput-object p1, Lpl/oskar/rosyjski/Sync;->res:Ljava/lang/String;

    const/4 p1, 0x3

    sput p1, Lpl/oskar/rosyjski/Sync;->st:I

    return-void
.end method

.method public linked()Z
    .locals 3
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 34
    invoke-virtual {p0}, Lpl/oskar/rosyjski/Sync;->p()Landroid/content/SharedPreferences;

    move-result-object v0

    const-string v1, "rt"

    const/4 v2, 0x0

    invoke-interface {v0, v1, v2}, Landroid/content/SharedPreferences;->getString(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    if-eqz v0, :cond_0

    const/4 v0, 0x1

    goto :goto_0

    :cond_0
    const/4 v0, 0x0

    :goto_0
    return v0
.end method

.method public login(Ljava/lang/String;Ljava/lang/String;)V
    .locals 2
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 44
    const/4 v0, 0x1

    sput v0, Lpl/oskar/rosyjski/Sync;->st:I

    const/4 v0, 0x0

    sput-object v0, Lpl/oskar/rosyjski/Sync;->res:Ljava/lang/String;

    .line 45
    new-instance v0, Ljava/lang/Thread;

    new-instance v1, Lpl/oskar/rosyjski/Sync$1;

    invoke-direct {v1, p0, p1, p2}, Lpl/oskar/rosyjski/Sync$1;-><init>(Lpl/oskar/rosyjski/Sync;Ljava/lang/String;Ljava/lang/String;)V

    invoke-direct {v0, v1}, Ljava/lang/Thread;-><init>(Ljava/lang/Runnable;)V

    .line 102
    invoke-virtual {v0}, Ljava/lang/Thread;->start()V

    .line 103
    return-void
.end method

.method public logout()V
    .locals 2
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 35
    invoke-virtual {p0}, Lpl/oskar/rosyjski/Sync;->p()Landroid/content/SharedPreferences;

    move-result-object v0

    invoke-interface {v0}, Landroid/content/SharedPreferences;->edit()Landroid/content/SharedPreferences$Editor;

    move-result-object v0

    const-string v1, "rt"

    invoke-interface {v0, v1}, Landroid/content/SharedPreferences$Editor;->remove(Ljava/lang/String;)Landroid/content/SharedPreferences$Editor;

    move-result-object v0

    invoke-interface {v0}, Landroid/content/SharedPreferences$Editor;->apply()V

    const/4 v0, 0x0

    sput-object v0, Lpl/oskar/rosyjski/Sync;->acc:Ljava/lang/String;

    const-wide/16 v0, 0x0

    sput-wide v0, Lpl/oskar/rosyjski/Sync;->accExp:J

    return-void
.end method

.method p()Landroid/content/SharedPreferences;
    .locals 3

    .line 30
    iget-object v0, p0, Lpl/oskar/rosyjski/Sync;->a:Landroid/app/Activity;

    const-string v1, "slovo_sync"

    const/4 v2, 0x0

    invoke-virtual {v0, v1, v2}, Landroid/app/Activity;->getSharedPreferences(Ljava/lang/String;I)Landroid/content/SharedPreferences;

    move-result-object v0

    return-object v0
.end method

.method public req(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
    .locals 8
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 135
    const/4 v0, 0x1

    sput v0, Lpl/oskar/rosyjski/Sync;->st:I

    const/4 v0, 0x0

    sput-object v0, Lpl/oskar/rosyjski/Sync;->res:Ljava/lang/String;

    .line 136
    new-instance v0, Ljava/lang/Thread;

    new-instance v7, Lpl/oskar/rosyjski/Sync$2;

    move-object v1, v7

    move-object v2, p0

    move-object v3, p2

    move-object v4, p1

    move-object v5, p3

    move-object v6, p4

    invoke-direct/range {v1 .. v6}, Lpl/oskar/rosyjski/Sync$2;-><init>(Lpl/oskar/rosyjski/Sync;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V

    invoke-direct {v0, v7}, Ljava/lang/Thread;-><init>(Ljava/lang/Runnable;)V

    .line 157
    invoke-virtual {v0}, Ljava/lang/Thread;->start()V

    .line 158
    return-void
.end method

.method public state()I
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 32
    sget v0, Lpl/oskar/rosyjski/Sync;->st:I

    return v0
.end method

.method public take()Ljava/lang/String;
    .locals 2
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 33
    sget-object v0, Lpl/oskar/rosyjski/Sync;->res:Ljava/lang/String;

    const/4 v1, 0x0

    sput-object v1, Lpl/oskar/rosyjski/Sync;->res:Ljava/lang/String;

    const/4 v1, 0x0

    sput v1, Lpl/oskar/rosyjski/Sync;->st:I

    if-nez v0, :cond_0

    const-string v0, ""

    :cond_0
    return-object v0
.end method
