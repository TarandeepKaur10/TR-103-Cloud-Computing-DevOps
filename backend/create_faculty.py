
from getpass import getpass

from src.database import SessionLocal
from src.models.user import User
from src.models.department import Department
from src.services.security import hash_password


def create_faculty():
    print("\n=== EventSphere Faculty Setup ===\n")

    name = input("Enter faculty name: ").strip()
    email = input("Enter faculty email: ").strip().lower()

    if not name or not email:
        print("Name and email are required.")
        return

    try:
        department_id = int(input("Enter department ID: "))
    except ValueError:
        print("Please enter a valid department ID.")
        return

    password = getpass("Enter faculty password: ")

    if len(password) < 12:
        print("Password must contain at least 12 characters.")
        return

    confirm_password = getpass("Confirm faculty password: ")

    if password != confirm_password:
        print("Passwords do not match.")
        return

    db = SessionLocal()

    try:
        department = db.query(Department).filter(
            Department.id == department_id
        ).first()

        if not department:
            print("Department not found.")
            return

        existing_user = db.query(User).filter(
            User.email == email
        ).first()

        if existing_user:
            print("An account with this email already exists.")
            return

        faculty = User(
            name=name,
            email=email,
            password_hash=hash_password(password),
            role="faculty",
            department_id=department_id
        )

        db.add(faculty)
        db.commit()
        db.refresh(faculty)

        print("\nFaculty account created successfully!")
        print("ID:", faculty.id)
        print("Name:", faculty.name)
        print("Email:", faculty.email)
        print("Role:", faculty.role)
        print("Department:", department.name)

    except Exception as error:
        db.rollback()
        print("FACULTY CREATION ERROR:", repr(error))

    finally:
        db.close()


if __name__ == "__main__":
    create_faculty()
