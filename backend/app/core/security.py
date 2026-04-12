import os
from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from dotenv import load_dotenv

from ..db.db_connection import get_db
from ..models.sqlalchemy_models import UserModel, OwnerModel

load_dotenv()

SECRET_KEY = os.getenv("JWT_SECRET", "supersecretkey")
ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))

pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")
# OAuth2PasswordBearer doesn't really matter for our custom frontend token handling, 
# but it's good for OpenAPI swagger docs.
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/users/login")

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password[:72], hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password[:72])

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=60)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        role: str = payload.get("role")
        if user_id is None or role is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    return {"user_id": user_id, "role": role}

def get_current_active_user(identity: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    if identity["role"] != "user":
        raise HTTPException(status_code=403, detail="Not authorized as a User")
    
    user = db.query(UserModel).filter(UserModel.user_id == identity["user_id"]).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return {"user": user, "role": "user"}

def get_current_active_owner(identity: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    if identity["role"] != "owner":
        raise HTTPException(status_code=403, detail="Not authorized as an Owner")
    
    owner = db.query(OwnerModel).filter(OwnerModel.owner_id == identity["user_id"]).first()
    if owner is None:
        raise HTTPException(status_code=404, detail="Owner not found")
    return {"user": owner, "role": "owner"}

def get_current_admin(identity: dict = Depends(get_current_user)):
    if identity["role"] != "admin":
        raise HTTPException(status_code=403, detail="Not authorized as an Admin")
    if identity["user_id"] != "admin":
        raise HTTPException(status_code=403, detail="Invalid admin identity")
    return {"user": {"email": "admin@parking.com"}, "role": "admin"}
