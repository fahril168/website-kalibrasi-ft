import pymysql

from app.core.security import hasher


PASSWORD = "password"
DATABASES = ("kalibrasi_ft", "kalibrasi_ft_audit")


def main() -> None:
    password_hash = hasher.hash(PASSWORD)
    for database in DATABASES:
        connection = pymysql.connect(
            host="127.0.0.1",
            user="root",
            password="",
            database=database,
        )
        try:
            with connection.cursor() as cursor:
                cursor.execute(
                    "UPDATE users SET password_hash=%s WHERE email LIKE %s",
                    (password_hash, "%@example.com"),
                )
                print(database, cursor.rowcount, password_hash[:12])
                if hasher.verify(password_hash, PASSWORD):
                    print("hash valid")
            connection.commit()
        finally:
            connection.close()


if __name__ == "__main__":
    main()
