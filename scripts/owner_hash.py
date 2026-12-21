"""Run locally. Paste only the resulting hash into the private Render environment."""
from getpass import getpass
import bcrypt

password = getpass("New hosted owner password: ")
if len(password) < 16 or len(password.encode()) > 72 or password != getpass("Repeat password: "):
    raise SystemExit("Passwords must match, contain 16+ characters and fit in 72 UTF-8 bytes.")
print(bcrypt.hashpw(password.encode(), bcrypt.gensalt(12)).decode())
