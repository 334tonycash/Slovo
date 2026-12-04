.class Lpl/oskar/rosyjski/Sync$1;
.super Ljava/lang/Object;
.source "Sync.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lpl/oskar/rosyjski/Sync;->login(Ljava/lang/String;Ljava/lang/String;)V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic this$0:Lpl/oskar/rosyjski/Sync;

.field final synthetic val$cid:Ljava/lang/String;

.field final synthetic val$sec:Ljava/lang/String;


# direct methods
.method constructor <init>(Lpl/oskar/rosyjski/Sync;Ljava/lang/String;Ljava/lang/String;)V
    .locals 0
    .annotation system Ldalvik/annotation/MethodParameters;
        accessFlags = {
            0x8010,
            0x1010,
            0x1010
        }
        names = {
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

    .line 45
    iput-object p1, p0, Lpl/oskar/rosyjski/Sync$1;->this$0:Lpl/oskar/rosyjski/Sync;

    iput-object p2, p0, Lpl/oskar/rosyjski/Sync$1;->val$cid:Ljava/lang/String;

    iput-object p3, p0, Lpl/oskar/rosyjski/Sync$1;->val$sec:Ljava/lang/String;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .locals 22

    .line 46
    move-object/from16 v1, p0

    const-string v2, "&redirect_uri="

    const-string v3, "US-ASCII"

    const-string v4, "UTF-8"

    .line 48
    const/16 v0, 0x20

    :try_start_0
    new-array v0, v0, [B

    new-instance v6, Ljava/security/SecureRandom;

    invoke-direct {v6}, Ljava/security/SecureRandom;-><init>()V

    invoke-virtual {v6, v0}, Ljava/security/SecureRandom;->nextBytes([B)V

    .line 49
    invoke-static {v0}, Lpl/oskar/rosyjski/Sync;->b64([B)Ljava/lang/String;

    move-result-object v6

    const-string v0, "SHA-256"

    invoke-static {v0}, Ljava/security/MessageDigest;->getInstance(Ljava/lang/String;)Ljava/security/MessageDigest;

    move-result-object v0

    invoke-virtual {v6, v3}, Ljava/lang/String;->getBytes(Ljava/lang/String;)[B

    move-result-object v7

    invoke-virtual {v0, v7}, Ljava/security/MessageDigest;->digest([B)[B

    move-result-object v0

    invoke-static {v0}, Lpl/oskar/rosyjski/Sync;->b64([B)Ljava/lang/String;

    move-result-object v0

    .line 50
    const/16 v7, 0x10

    new-array v7, v7, [B

    new-instance v8, Ljava/security/SecureRandom;

    invoke-direct {v8}, Ljava/security/SecureRandom;-><init>()V

    invoke-virtual {v8, v7}, Ljava/security/SecureRandom;->nextBytes([B)V

    invoke-static {v7}, Lpl/oskar/rosyjski/Sync;->b64([B)Ljava/lang/String;

    move-result-object v7

    .line 51
    new-instance v8, Ljava/net/ServerSocket;

    const-string v9, "127.0.0.1"

    invoke-static {v9}, Ljava/net/InetAddress;->getByName(Ljava/lang/String;)Ljava/net/InetAddress;

    move-result-object v9

    const/4 v10, 0x0

    const/4 v11, 0x1

    invoke-direct {v8, v10, v11, v9}, Ljava/net/ServerSocket;-><init>(IILjava/net/InetAddress;)V
    :try_end_0
    .catch Ljava/net/SocketTimeoutException; {:try_start_0 .. :try_end_0} :catch_1
    .catchall {:try_start_0 .. :try_end_0} :catchall_7

    .line 52
    const v9, 0x493e0

    :try_start_1
    invoke-virtual {v8, v9}, Ljava/net/ServerSocket;->setSoTimeout(I)V

    .line 53
    new-instance v9, Ljava/lang/StringBuilder;

    invoke-direct {v9}, Ljava/lang/StringBuilder;-><init>()V

    const-string v12, "http://127.0.0.1:"

    invoke-virtual {v9, v12}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v9

    invoke-virtual {v8}, Ljava/net/ServerSocket;->getLocalPort()I

    move-result v12

    invoke-virtual {v9, v12}, Ljava/lang/StringBuilder;->append(I)Ljava/lang/StringBuilder;

    move-result-object v9

    invoke-virtual {v9}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v9

    .line 54
    new-instance v12, Ljava/lang/StringBuilder;

    invoke-direct {v12}, Ljava/lang/StringBuilder;-><init>()V

    const-string v13, "https://accounts.google.com/o/oauth2/v2/auth?client_id="

    invoke-virtual {v12, v13}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v12

    iget-object v13, v1, Lpl/oskar/rosyjski/Sync$1;->val$cid:Ljava/lang/String;

    invoke-static {v13}, Lpl/oskar/rosyjski/Sync;->enc(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v13

    invoke-virtual {v12, v13}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v12

    invoke-virtual {v12, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v12

    invoke-static {v9}, Lpl/oskar/rosyjski/Sync;->enc(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v13

    invoke-virtual {v12, v13}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v12

    const-string v13, "&response_type=code&scope="

    invoke-virtual {v12, v13}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v12

    const-string v13, "https://www.googleapis.com/auth/drive.appdata"

    invoke-static {v13}, Lpl/oskar/rosyjski/Sync;->enc(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v13

    invoke-virtual {v12, v13}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v12

    const-string v13, "&code_challenge="

    invoke-virtual {v12, v13}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v12

    invoke-virtual {v12, v0}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    const-string v12, "&code_challenge_method=S256&state="

    invoke-virtual {v0, v12}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    invoke-virtual {v0, v7}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    const-string v12, "&access_type=offline&prompt=consent"

    invoke-virtual {v0, v12}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    invoke-virtual {v0}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v0

    .line 56
    iget-object v12, v1, Lpl/oskar/rosyjski/Sync$1;->this$0:Lpl/oskar/rosyjski/Sync;

    iget-object v12, v12, Lpl/oskar/rosyjski/Sync;->a:Landroid/app/Activity;

    new-instance v13, Lpl/oskar/rosyjski/Sync$1$1;

    invoke-direct {v13, v1, v0}, Lpl/oskar/rosyjski/Sync$1$1;-><init>(Lpl/oskar/rosyjski/Sync$1;Ljava/lang/String;)V

    invoke-virtual {v12, v13}, Landroid/app/Activity;->runOnUiThread(Ljava/lang/Runnable;)V
    :try_end_1
    .catch Ljava/net/SocketTimeoutException; {:try_start_1 .. :try_end_1} :catch_0
    .catchall {:try_start_1 .. :try_end_1} :catchall_6

    .line 60
    const/4 v0, 0x0

    const/4 v12, 0x0

    .line 61
    :goto_0
    const-string v13, "error"

    if-nez v0, :cond_d

    if-nez v12, :cond_d

    .line 62
    :try_start_2
    invoke-virtual {v8}, Ljava/net/ServerSocket;->accept()Ljava/net/Socket;

    move-result-object v14
    :try_end_2
    .catch Ljava/net/SocketTimeoutException; {:try_start_2 .. :try_end_2} :catch_0
    .catchall {:try_start_2 .. :try_end_2} :catchall_6

    .line 64
    :try_start_3
    new-instance v15, Ljava/io/BufferedReader;

    new-instance v5, Ljava/io/InputStreamReader;

    invoke-virtual {v14}, Ljava/net/Socket;->getInputStream()Ljava/io/InputStream;

    move-result-object v10

    invoke-direct {v5, v10, v4}, Ljava/io/InputStreamReader;-><init>(Ljava/io/InputStream;Ljava/lang/String;)V

    invoke-direct {v15, v5}, Ljava/io/BufferedReader;-><init>(Ljava/io/Reader;)V

    .line 65
    invoke-virtual {v15}, Ljava/io/BufferedReader;->readLine()Ljava/lang/String;

    move-result-object v5
    :try_end_3
    .catchall {:try_start_3 .. :try_end_3} :catchall_1

    .line 66
    const-string v10, ""

    if-eqz v5, :cond_0

    :try_start_4
    const-string v15, "GET "

    invoke-virtual {v5, v15}, Ljava/lang/String;->startsWith(Ljava/lang/String;)Z

    move-result v15

    if-eqz v15, :cond_0

    const-string v15, " "

    invoke-virtual {v5, v15}, Ljava/lang/String;->split(Ljava/lang/String;)[Ljava/lang/String;

    move-result-object v5

    aget-object v5, v5, v11

    goto :goto_1

    :cond_0
    move-object v5, v10

    .line 67
    :goto_1
    const/16 v15, 0x3f

    invoke-virtual {v5, v15}, Ljava/lang/String;->indexOf(I)I

    move-result v15

    .line 68
    if-ltz v15, :cond_1

    add-int/lit8 v15, v15, 0x1

    invoke-virtual {v5, v15}, Ljava/lang/String;->substring(I)Ljava/lang/String;

    move-result-object v10

    .line 69
    :cond_1
    nop

    .line 70
    const-string v5, "&"

    invoke-virtual {v10, v5}, Ljava/lang/String;->split(Ljava/lang/String;)[Ljava/lang/String;

    move-result-object v5

    array-length v10, v5

    move-object/from16 v18, v6

    const/4 v6, 0x0

    const/4 v11, 0x0

    const/4 v15, 0x0

    const/16 v17, 0x0

    :goto_2
    if-ge v6, v10, :cond_6

    move/from16 v19, v10

    aget-object v10, v5, v6

    .line 71
    move-object/from16 v20, v5

    const/16 v5, 0x3d

    invoke-virtual {v10, v5}, Ljava/lang/String;->indexOf(I)I

    move-result v5

    if-gez v5, :cond_2

    move-object/from16 v16, v2

    move-object/from16 v21, v9

    const/4 v9, 0x0

    goto :goto_3

    .line 72
    :cond_2
    move-object/from16 v16, v2

    move-object/from16 v21, v9

    const/4 v9, 0x0

    invoke-virtual {v10, v9, v5}, Ljava/lang/String;->substring(II)Ljava/lang/String;

    move-result-object v2

    add-int/lit8 v5, v5, 0x1

    invoke-virtual {v10, v5}, Ljava/lang/String;->substring(I)Ljava/lang/String;

    move-result-object v5

    invoke-static {v5, v4}, Ljava/net/URLDecoder;->decode(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v5

    .line 73
    const-string v10, "code"

    invoke-virtual {v2, v10}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v10

    if-eqz v10, :cond_3

    move-object v15, v5

    goto :goto_3

    :cond_3
    invoke-virtual {v2, v13}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v10

    if-eqz v10, :cond_4

    move-object/from16 v17, v5

    goto :goto_3

    :cond_4
    const-string v10, "state"

    invoke-virtual {v2, v10}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v2

    if-eqz v2, :cond_5

    move-object v11, v5

    .line 70
    :cond_5
    :goto_3
    add-int/lit8 v6, v6, 0x1

    move-object/from16 v2, v16

    move/from16 v10, v19

    move-object/from16 v5, v20

    move-object/from16 v9, v21

    goto :goto_2

    .line 75
    :cond_6
    move-object/from16 v16, v2

    move-object/from16 v21, v9

    const/4 v9, 0x0

    if-nez v15, :cond_8

    if-eqz v17, :cond_7

    goto :goto_4

    :cond_7
    const/4 v2, 0x0

    goto :goto_5

    :cond_8
    :goto_4
    const/4 v2, 0x1

    .line 76
    :goto_5
    if-eqz v2, :cond_9

    invoke-virtual {v7, v11}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v5

    if-nez v5, :cond_9

    const-string v17, "z\u0142y stan"

    const/4 v15, 0x0

    .line 77
    :cond_9
    new-instance v5, Ljava/lang/StringBuilder;

    invoke-direct {v5}, Ljava/lang/StringBuilder;-><init>()V

    const-string v6, "intent://#Intent;package="

    invoke-virtual {v5, v6}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v5

    iget-object v6, v1, Lpl/oskar/rosyjski/Sync$1;->this$0:Lpl/oskar/rosyjski/Sync;

    iget-object v6, v6, Lpl/oskar/rosyjski/Sync;->a:Landroid/app/Activity;

    invoke-virtual {v6}, Landroid/app/Activity;->getPackageName()Ljava/lang/String;

    move-result-object v6

    invoke-virtual {v5, v6}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v5

    const-string v6, ";end"

    invoke-virtual {v5, v6}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v5

    invoke-virtual {v5}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v5

    .line 78
    new-instance v6, Ljava/lang/StringBuilder;

    invoke-direct {v6}, Ljava/lang/StringBuilder;-><init>()V

    const-string v10, "<!doctype html><meta charset=utf-8><meta name=viewport content=\'width=device-width,initial-scale=1\'><body style=\'font-family:sans-serif;background:#0A0D18;color:#fff;text-align:center;padding:48px 20px\'><h2>"

    invoke-virtual {v6, v10}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v6

    .line 80
    if-eqz v15, :cond_a

    const-string v10, "Po\u0142\u0105czono ze Slovo \u2713"

    goto :goto_6

    :cond_a
    const-string v10, "Nie uda\u0142o si\u0119 po\u0142\u0105czy\u0107"

    :goto_6
    invoke-virtual {v6, v10}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v6

    const-string v10, "</h2><p style=\'color:#aab\'>"

    invoke-virtual {v6, v10}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v6

    .line 81
    if-eqz v15, :cond_b

    const-string v10, "Mo\u017cesz wr\u00f3ci\u0107 do aplikacji."

    goto :goto_7

    :cond_b
    const-string v10, "Wr\u00f3\u0107 do aplikacji i spr\u00f3buj jeszcze raz."

    :goto_7
    invoke-virtual {v6, v10}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v6

    const-string v10, "</p><p><a href=\'"

    invoke-virtual {v6, v10}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v6

    invoke-virtual {v6, v5}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v6

    const-string v10, "\' style=\'display:inline-block;margin-top:16px;padding:14px 22px;border-radius:14px;background:#3B6FE0;color:#fff;text-decoration:none\'>Wr\u00f3\u0107 do Slovo</a></p><script>setTimeout(function(){location.href=\'"

    invoke-virtual {v6, v10}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v6

    invoke-virtual {v6, v5}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v5

    const-string v6, "\'},600)</script></body>"

    invoke-virtual {v5, v6}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v5

    invoke-virtual {v5}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v5

    .line 84
    invoke-virtual {v5, v4}, Ljava/lang/String;->getBytes(Ljava/lang/String;)[B

    move-result-object v5

    .line 85
    invoke-virtual {v14}, Ljava/net/Socket;->getOutputStream()Ljava/io/OutputStream;

    move-result-object v6

    .line 86
    new-instance v10, Ljava/lang/StringBuilder;

    invoke-direct {v10}, Ljava/lang/StringBuilder;-><init>()V

    const-string v11, "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: "

    invoke-virtual {v10, v11}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v10

    array-length v11, v5

    invoke-virtual {v10, v11}, Ljava/lang/StringBuilder;->append(I)Ljava/lang/StringBuilder;

    move-result-object v10

    const-string v11, "\r\nConnection: close\r\n\r\n"

    invoke-virtual {v10, v11}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v10

    invoke-virtual {v10}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v10

    invoke-virtual {v10, v3}, Ljava/lang/String;->getBytes(Ljava/lang/String;)[B

    move-result-object v10

    invoke-virtual {v6, v10}, Ljava/io/OutputStream;->write([B)V

    .line 87
    invoke-virtual {v6, v5}, Ljava/io/OutputStream;->write([B)V

    invoke-virtual {v6}, Ljava/io/OutputStream;->flush()V
    :try_end_4
    .catchall {:try_start_4 .. :try_end_4} :catchall_1

    .line 88
    if-eqz v2, :cond_c

    move-object/from16 v12, v17

    goto :goto_8

    :cond_c
    move-object v15, v0

    .line 89
    :goto_8
    :try_start_5
    invoke-virtual {v14}, Ljava/net/Socket;->close()V
    :try_end_5
    .catchall {:try_start_5 .. :try_end_5} :catchall_0

    goto :goto_9

    :catchall_0
    move-exception v0

    .line 90
    :goto_9
    move-object v0, v15

    move-object/from16 v2, v16

    move-object/from16 v6, v18

    move-object/from16 v9, v21

    const/4 v10, 0x0

    const/4 v11, 0x1

    goto/16 :goto_0

    .line 89
    :catchall_1
    move-exception v0

    move-object v2, v0

    :try_start_6
    invoke-virtual {v14}, Ljava/net/Socket;->close()V
    :try_end_6
    .catchall {:try_start_6 .. :try_end_6} :catchall_2

    goto :goto_a

    :catchall_2
    move-exception v0

    :goto_a
    :try_start_7
    throw v2

    .line 61
    :cond_d
    move-object/from16 v16, v2

    move-object/from16 v18, v6

    move-object/from16 v21, v9

    .line 91
    if-nez v0, :cond_f

    iget-object v0, v1, Lpl/oskar/rosyjski/Sync$1;->this$0:Lpl/oskar/rosyjski/Sync;

    if-nez v12, :cond_e

    const-string v12, "anulowano"

    :cond_e
    invoke-virtual {v0, v12}, Lpl/oskar/rosyjski/Sync;->fail(Ljava/lang/String;)V
    :try_end_7
    .catch Ljava/net/SocketTimeoutException; {:try_start_7 .. :try_end_7} :catch_0
    .catchall {:try_start_7 .. :try_end_7} :catchall_6

    .line 101
    :try_start_8
    invoke-virtual {v8}, Ljava/net/ServerSocket;->close()V
    :try_end_8
    .catchall {:try_start_8 .. :try_end_8} :catchall_3

    goto :goto_b

    :catchall_3
    move-exception v0

    .line 91
    :goto_b
    return-void

    .line 92
    :cond_f
    :try_start_9
    const-string v2, "https://oauth2.googleapis.com/token"

    new-instance v3, Ljava/lang/StringBuilder;

    invoke-direct {v3}, Ljava/lang/StringBuilder;-><init>()V

    const-string v4, "code="

    invoke-virtual {v3, v4}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v3

    invoke-static {v0}, Lpl/oskar/rosyjski/Sync;->enc(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    invoke-virtual {v3, v0}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    const-string v3, "&client_id="

    invoke-virtual {v0, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    iget-object v3, v1, Lpl/oskar/rosyjski/Sync$1;->val$cid:Ljava/lang/String;

    invoke-static {v3}, Lpl/oskar/rosyjski/Sync;->enc(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v3

    invoke-virtual {v0, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    const-string v3, "&client_secret="

    invoke-virtual {v0, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    iget-object v3, v1, Lpl/oskar/rosyjski/Sync$1;->val$sec:Ljava/lang/String;

    invoke-static {v3}, Lpl/oskar/rosyjski/Sync;->enc(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v3

    invoke-virtual {v0, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    move-object/from16 v3, v16

    invoke-virtual {v0, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    invoke-static/range {v21 .. v21}, Lpl/oskar/rosyjski/Sync;->enc(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v3

    invoke-virtual {v0, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    const-string v3, "&grant_type=authorization_code&code_verifier="

    invoke-virtual {v0, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    move-object/from16 v3, v18

    invoke-virtual {v0, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    invoke-virtual {v0}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v0

    invoke-static {v2, v0}, Lpl/oskar/rosyjski/Sync;->post(Ljava/lang/String;Ljava/lang/String;)Lorg/json/JSONObject;

    move-result-object v0

    .line 94
    const-string v2, "refresh_token"

    const/4 v3, 0x0

    invoke-virtual {v0, v2, v3}, Lorg/json/JSONObject;->optString(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v2

    .line 95
    if-eqz v2, :cond_11

    invoke-virtual {v2}, Ljava/lang/String;->length()I

    move-result v3

    if-nez v3, :cond_10

    goto :goto_c

    .line 96
    :cond_10
    iget-object v3, v1, Lpl/oskar/rosyjski/Sync$1;->this$0:Lpl/oskar/rosyjski/Sync;

    invoke-virtual {v3}, Lpl/oskar/rosyjski/Sync;->p()Landroid/content/SharedPreferences;

    move-result-object v3

    invoke-interface {v3}, Landroid/content/SharedPreferences;->edit()Landroid/content/SharedPreferences$Editor;

    move-result-object v3

    const-string v4, "rt"

    invoke-interface {v3, v4, v2}, Landroid/content/SharedPreferences$Editor;->putString(Ljava/lang/String;Ljava/lang/String;)Landroid/content/SharedPreferences$Editor;

    move-result-object v2

    const-string v3, "cid"

    iget-object v4, v1, Lpl/oskar/rosyjski/Sync$1;->val$cid:Ljava/lang/String;

    invoke-interface {v2, v3, v4}, Landroid/content/SharedPreferences$Editor;->putString(Ljava/lang/String;Ljava/lang/String;)Landroid/content/SharedPreferences$Editor;

    move-result-object v2

    const-string v3, "sec"

    iget-object v4, v1, Lpl/oskar/rosyjski/Sync$1;->val$sec:Ljava/lang/String;

    invoke-interface {v2, v3, v4}, Landroid/content/SharedPreferences$Editor;->putString(Ljava/lang/String;Ljava/lang/String;)Landroid/content/SharedPreferences$Editor;

    move-result-object v2

    invoke-interface {v2}, Landroid/content/SharedPreferences$Editor;->apply()V

    .line 97
    const-string v2, "access_token"

    const/4 v3, 0x0

    invoke-virtual {v0, v2, v3}, Lorg/json/JSONObject;->optString(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v2

    sput-object v2, Lpl/oskar/rosyjski/Sync;->acc:Ljava/lang/String;

    invoke-static {}, Ljava/lang/System;->currentTimeMillis()J

    move-result-wide v2

    const-string v4, "expires_in"

    const-wide/16 v5, 0xe10

    invoke-virtual {v0, v4, v5, v6}, Lorg/json/JSONObject;->optLong(Ljava/lang/String;J)J

    move-result-wide v4

    const-wide/16 v6, 0x3e8

    mul-long v4, v4, v6

    add-long/2addr v2, v4

    sput-wide v2, Lpl/oskar/rosyjski/Sync;->accExp:J

    .line 98
    iget-object v0, v1, Lpl/oskar/rosyjski/Sync$1;->this$0:Lpl/oskar/rosyjski/Sync;

    const-string v2, "ok"

    invoke-virtual {v0, v2}, Lpl/oskar/rosyjski/Sync;->done(Ljava/lang/String;)V
    :try_end_9
    .catch Ljava/net/SocketTimeoutException; {:try_start_9 .. :try_end_9} :catch_0
    .catchall {:try_start_9 .. :try_end_9} :catchall_6

    .line 101
    :try_start_a
    invoke-virtual {v8}, Ljava/net/ServerSocket;->close()V
    :try_end_a
    .catchall {:try_start_a .. :try_end_a} :catchall_4

    goto :goto_10

    :catchall_4
    move-exception v0

    goto :goto_10

    .line 95
    :cond_11
    :goto_c
    :try_start_b
    iget-object v2, v1, Lpl/oskar/rosyjski/Sync$1;->this$0:Lpl/oskar/rosyjski/Sync;

    const-string v3, "error_description"

    const-string v4, "brak tokenu"

    invoke-virtual {v0, v13, v4}, Lorg/json/JSONObject;->optString(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v4

    invoke-virtual {v0, v3, v4}, Lorg/json/JSONObject;->optString(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    invoke-virtual {v2, v0}, Lpl/oskar/rosyjski/Sync;->fail(Ljava/lang/String;)V
    :try_end_b
    .catch Ljava/net/SocketTimeoutException; {:try_start_b .. :try_end_b} :catch_0
    .catchall {:try_start_b .. :try_end_b} :catchall_6

    .line 101
    :try_start_c
    invoke-virtual {v8}, Ljava/net/ServerSocket;->close()V
    :try_end_c
    .catchall {:try_start_c .. :try_end_c} :catchall_5

    goto :goto_d

    :catchall_5
    move-exception v0

    .line 95
    :goto_d
    return-void

    .line 100
    :catchall_6
    move-exception v0

    move-object v5, v8

    goto :goto_e

    .line 99
    :catch_0
    move-exception v0

    move-object v5, v8

    goto :goto_f

    .line 100
    :catchall_7
    move-exception v0

    const/4 v3, 0x0

    move-object v5, v3

    :goto_e
    :try_start_d
    iget-object v2, v1, Lpl/oskar/rosyjski/Sync$1;->this$0:Lpl/oskar/rosyjski/Sync;

    invoke-virtual {v0}, Ljava/lang/Throwable;->getMessage()Ljava/lang/String;

    move-result-object v0

    invoke-static {v0}, Ljava/lang/String;->valueOf(Ljava/lang/Object;)Ljava/lang/String;

    move-result-object v0

    invoke-virtual {v2, v0}, Lpl/oskar/rosyjski/Sync;->fail(Ljava/lang/String;)V
    :try_end_d
    .catchall {:try_start_d .. :try_end_d} :catchall_8

    .line 101
    if-eqz v5, :cond_12

    :try_start_e
    invoke-virtual {v5}, Ljava/net/ServerSocket;->close()V
    :try_end_e
    .catchall {:try_start_e .. :try_end_e} :catchall_4

    goto :goto_10

    .line 99
    :catch_1
    move-exception v0

    const/4 v3, 0x0

    move-object v5, v3

    :goto_f
    :try_start_f
    iget-object v0, v1, Lpl/oskar/rosyjski/Sync$1;->this$0:Lpl/oskar/rosyjski/Sync;

    const-string v2, "czas min\u0105\u0142"

    invoke-virtual {v0, v2}, Lpl/oskar/rosyjski/Sync;->fail(Ljava/lang/String;)V
    :try_end_f
    .catchall {:try_start_f .. :try_end_f} :catchall_8

    .line 101
    if-eqz v5, :cond_12

    :try_start_10
    invoke-virtual {v5}, Ljava/net/ServerSocket;->close()V
    :try_end_10
    .catchall {:try_start_10 .. :try_end_10} :catchall_4

    .line 102
    :cond_12
    :goto_10
    return-void

    .line 101
    :catchall_8
    move-exception v0

    move-object v2, v0

    if-eqz v5, :cond_13

    :try_start_11
    invoke-virtual {v5}, Ljava/net/ServerSocket;->close()V
    :try_end_11
    .catchall {:try_start_11 .. :try_end_11} :catchall_9

    goto :goto_11

    :catchall_9
    move-exception v0

    :cond_13
    :goto_11
    throw v2
.end method
