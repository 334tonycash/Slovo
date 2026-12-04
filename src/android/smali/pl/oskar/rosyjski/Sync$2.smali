.class Lpl/oskar/rosyjski/Sync$2;
.super Ljava/lang/Object;
.source "Sync.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lpl/oskar/rosyjski/Sync;->req(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic this$0:Lpl/oskar/rosyjski/Sync;

.field final synthetic val$body:Ljava/lang/String;

.field final synthetic val$ctype:Ljava/lang/String;

.field final synthetic val$method:Ljava/lang/String;

.field final synthetic val$url:Ljava/lang/String;


# direct methods
.method constructor <init>(Lpl/oskar/rosyjski/Sync;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
    .locals 0
    .annotation system Ldalvik/annotation/MethodParameters;
        accessFlags = {
            0x8010,
            0x1010,
            0x1010,
            0x1010,
            0x1010
        }
        names = {
            null,
            null,
            null,
            null,
            null
        }
    .end annotation

    .annotation system Ldalvik/annotation/Signature;
        value = {
            "()V"
        }
    .end annotation

    .line 136
    iput-object p1, p0, Lpl/oskar/rosyjski/Sync$2;->this$0:Lpl/oskar/rosyjski/Sync;

    iput-object p2, p0, Lpl/oskar/rosyjski/Sync$2;->val$url:Ljava/lang/String;

    iput-object p3, p0, Lpl/oskar/rosyjski/Sync$2;->val$method:Ljava/lang/String;

    iput-object p4, p0, Lpl/oskar/rosyjski/Sync$2;->val$body:Ljava/lang/String;

    iput-object p5, p0, Lpl/oskar/rosyjski/Sync$2;->val$ctype:Ljava/lang/String;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .locals 8

    .line 138
    const-string v0, "PATCH"

    const-string v1, "t"

    const-string v2, "s"

    :try_start_0
    iget-object v3, p0, Lpl/oskar/rosyjski/Sync$2;->this$0:Lpl/oskar/rosyjski/Sync;

    invoke-virtual {v3}, Lpl/oskar/rosyjski/Sync;->access()Ljava/lang/String;

    move-result-object v3

    .line 139
    const/16 v4, 0x191

    if-nez v3, :cond_0

    iget-object v0, p0, Lpl/oskar/rosyjski/Sync$2;->this$0:Lpl/oskar/rosyjski/Sync;

    new-instance v3, Lorg/json/JSONObject;

    invoke-direct {v3}, Lorg/json/JSONObject;-><init>()V

    invoke-virtual {v3, v2, v4}, Lorg/json/JSONObject;->put(Ljava/lang/String;I)Lorg/json/JSONObject;

    move-result-object v3

    const-string v4, ""

    invoke-virtual {v3, v1, v4}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;

    move-result-object v3

    invoke-virtual {v3}, Ljava/lang/Object;->toString()Ljava/lang/String;

    move-result-object v3

    invoke-virtual {v0, v3}, Lpl/oskar/rosyjski/Sync;->done(Ljava/lang/String;)V

    return-void

    .line 140
    :cond_0
    new-instance v5, Ljava/net/URL;

    iget-object v6, p0, Lpl/oskar/rosyjski/Sync$2;->val$url:Ljava/lang/String;

    invoke-direct {v5, v6}, Ljava/net/URL;-><init>(Ljava/lang/String;)V

    invoke-virtual {v5}, Ljava/net/URL;->openConnection()Ljava/net/URLConnection;

    move-result-object v5

    check-cast v5, Ljava/net/HttpURLConnection;

    .line 141
    iget-object v6, p0, Lpl/oskar/rosyjski/Sync$2;->val$method:Ljava/lang/String;

    invoke-virtual {v0, v6}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v6

    .line 142
    if-eqz v6, :cond_1

    const-string v7, "POST"

    goto :goto_0

    :cond_1
    iget-object v7, p0, Lpl/oskar/rosyjski/Sync$2;->val$method:Ljava/lang/String;

    :goto_0
    invoke-virtual {v5, v7}, Ljava/net/HttpURLConnection;->setRequestMethod(Ljava/lang/String;)V

    .line 143
    if-eqz v6, :cond_2

    const-string v6, "X-HTTP-Method-Override"

    invoke-virtual {v5, v6, v0}, Ljava/net/HttpURLConnection;->setRequestProperty(Ljava/lang/String;Ljava/lang/String;)V

    .line 144
    :cond_2
    const/16 v0, 0x3a98

    invoke-virtual {v5, v0}, Ljava/net/HttpURLConnection;->setConnectTimeout(I)V

    const/16 v0, 0x7530

    invoke-virtual {v5, v0}, Ljava/net/HttpURLConnection;->setReadTimeout(I)V

    .line 145
    const-string v0, "Authorization"

    new-instance v6, Ljava/lang/StringBuilder;

    invoke-direct {v6}, Ljava/lang/StringBuilder;-><init>()V

    const-string v7, "Bearer "

    invoke-virtual {v6, v7}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v6

    invoke-virtual {v6, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v3

    invoke-virtual {v3}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v3

    invoke-virtual {v5, v0, v3}, Ljava/net/HttpURLConnection;->setRequestProperty(Ljava/lang/String;Ljava/lang/String;)V

    .line 146
    iget-object v0, p0, Lpl/oskar/rosyjski/Sync$2;->val$body:Ljava/lang/String;

    if-eqz v0, :cond_4

    iget-object v0, p0, Lpl/oskar/rosyjski/Sync$2;->val$body:Ljava/lang/String;

    invoke-virtual {v0}, Ljava/lang/String;->length()I

    move-result v0

    if-lez v0, :cond_4

    .line 147
    const/4 v0, 0x1

    invoke-virtual {v5, v0}, Ljava/net/HttpURLConnection;->setDoOutput(Z)V

    .line 148
    iget-object v0, p0, Lpl/oskar/rosyjski/Sync$2;->val$ctype:Ljava/lang/String;

    if-eqz v0, :cond_3

    iget-object v0, p0, Lpl/oskar/rosyjski/Sync$2;->val$ctype:Ljava/lang/String;

    invoke-virtual {v0}, Ljava/lang/String;->length()I

    move-result v0

    if-lez v0, :cond_3

    const-string v0, "Content-Type"

    iget-object v3, p0, Lpl/oskar/rosyjski/Sync$2;->val$ctype:Ljava/lang/String;

    invoke-virtual {v5, v0, v3}, Ljava/net/HttpURLConnection;->setRequestProperty(Ljava/lang/String;Ljava/lang/String;)V

    .line 149
    :cond_3
    invoke-virtual {v5}, Ljava/net/HttpURLConnection;->getOutputStream()Ljava/io/OutputStream;

    move-result-object v0

    iget-object v3, p0, Lpl/oskar/rosyjski/Sync$2;->val$body:Ljava/lang/String;

    const-string v6, "UTF-8"

    invoke-virtual {v3, v6}, Ljava/lang/String;->getBytes(Ljava/lang/String;)[B

    move-result-object v3

    invoke-virtual {v0, v3}, Ljava/io/OutputStream;->write([B)V

    invoke-virtual {v0}, Ljava/io/OutputStream;->close()V

    .line 151
    :cond_4
    invoke-virtual {v5}, Ljava/net/HttpURLConnection;->getResponseCode()I

    move-result v0

    .line 152
    if-ne v0, v4, :cond_5

    const/4 v3, 0x0

    sput-object v3, Lpl/oskar/rosyjski/Sync;->acc:Ljava/lang/String;

    const-wide/16 v3, 0x0

    sput-wide v3, Lpl/oskar/rosyjski/Sync;->accExp:J

    .line 153
    :cond_5
    iget-object v3, p0, Lpl/oskar/rosyjski/Sync$2;->this$0:Lpl/oskar/rosyjski/Sync;

    new-instance v4, Lorg/json/JSONObject;

    invoke-direct {v4}, Lorg/json/JSONObject;-><init>()V

    invoke-virtual {v4, v2, v0}, Lorg/json/JSONObject;->put(Ljava/lang/String;I)Lorg/json/JSONObject;

    move-result-object v0

    invoke-static {v5}, Lpl/oskar/rosyjski/Sync;->read(Ljava/net/HttpURLConnection;)Ljava/lang/String;

    move-result-object v4

    invoke-virtual {v0, v1, v4}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;

    move-result-object v0

    invoke-virtual {v0}, Ljava/lang/Object;->toString()Ljava/lang/String;

    move-result-object v0

    invoke-virtual {v3, v0}, Lpl/oskar/rosyjski/Sync;->done(Ljava/lang/String;)V
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_0

    .line 156
    goto :goto_1

    .line 154
    :catchall_0
    move-exception v0

    .line 155
    :try_start_1
    iget-object v3, p0, Lpl/oskar/rosyjski/Sync$2;->this$0:Lpl/oskar/rosyjski/Sync;

    new-instance v4, Lorg/json/JSONObject;

    invoke-direct {v4}, Lorg/json/JSONObject;-><init>()V

    const/4 v5, 0x0

    invoke-virtual {v4, v2, v5}, Lorg/json/JSONObject;->put(Ljava/lang/String;I)Lorg/json/JSONObject;

    move-result-object v2

    invoke-virtual {v0}, Ljava/lang/Throwable;->getMessage()Ljava/lang/String;

    move-result-object v0

    invoke-static {v0}, Ljava/lang/String;->valueOf(Ljava/lang/Object;)Ljava/lang/String;

    move-result-object v0

    invoke-virtual {v2, v1, v0}, Lorg/json/JSONObject;->put(Ljava/lang/String;Ljava/lang/Object;)Lorg/json/JSONObject;

    move-result-object v0

    invoke-virtual {v0}, Ljava/lang/Object;->toString()Ljava/lang/String;

    move-result-object v0

    invoke-virtual {v3, v0}, Lpl/oskar/rosyjski/Sync;->done(Ljava/lang/String;)V
    :try_end_1
    .catchall {:try_start_1 .. :try_end_1} :catchall_1

    goto :goto_1

    :catchall_1
    move-exception v0

    iget-object v0, p0, Lpl/oskar/rosyjski/Sync$2;->this$0:Lpl/oskar/rosyjski/Sync;

    const-string v1, "b\u0142\u0105d"

    invoke-virtual {v0, v1}, Lpl/oskar/rosyjski/Sync;->fail(Ljava/lang/String;)V

    .line 157
    :goto_1
    return-void
.end method
