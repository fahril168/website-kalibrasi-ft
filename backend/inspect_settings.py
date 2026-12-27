import pymysql


connection = pymysql.connect(
    host="127.0.0.1",
    user="root",
    password="",
    database="kalibrasi_ft_audit",
)
try:
    with connection.cursor() as cursor:
        cursor.execute("SELECT `key`, `value` FROM settings ORDER BY `key`")
        for row in cursor.fetchall():
            print(row)
finally:
    connection.close()
