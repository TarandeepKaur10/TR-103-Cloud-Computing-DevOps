
from getpass import getpass

from src.database import SessionLocal
from src.models.user import User
from src.services.security import hash_password


def create_admin():
    print("\n=== EventSphere Initial Admin Setup ===\n")

    name = input("Enter admin name: ").strip()
    email = input("Enter admin email: ").strip().lower()

    if not name or not email:
        print("Name and email are required.")
        return

    password = getpass("Enter admin password: ")

    if len(password) < 12:
        print("Password must contain at least 12 characters.")
        return

    confirm_password = getpass("Confirm admin password: ")

    if password != confirm_password:
        print("Passwords do not match.")
        return

    db = SessionLocal()

    try:
        existing_user = db.query(User).filter(
            User.email == email
        ).first()

        if existing_user:
            print("An account with this email already exists.")
            print("No changes were made.")
            return

        admin = User(
            name=name,
            email=email,
            password_hash=hash_password(password),
            role="admin",
            department_id=None
        )

        db.add(admin)
        db.commit()

        print("\nAdmin account created successfully!")
        print("Name:", admin.name)
        print("Email:", admin.email)
        print("Role:", admin.role)

    except Exception as error:
        db.rollback()
        print("ADMIN CREATION ERROR:", repr(error))

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
