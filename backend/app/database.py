"""
MongoDB Database Connection Module
Safely connects to MongoDB Atlas in the cloud with resilient DNS & SSL support.
"""
import certifi
import dns.resolver
from pymongo import MongoClient
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError
from app.config import settings

# Configure public DNS nameservers for SRV queries (prevents router DNS blocks on different Wi-Fi)
try:
    resolver = dns.resolver.Resolver(configure=True)
    # Add Google and Cloudflare DNS as fallbacks
    resolver.nameservers = ['8.8.8.8', '8.8.4.4', '1.1.1.1'] + resolver.nameservers
    dns.resolver.default_resolver = resolver
except Exception as e:
    print(f"[DNS Note] Using default system DNS resolver: {e}")

client = None
db = None
is_connected = False


def get_database():
    """Returns the connected MongoDB database, or None if not connected."""
    global client, db, is_connected
    if db is not None and is_connected:
        return db

    try:
        # Connect to MongoDB Atlas with trusted CA certs and 5s timeout
        client = MongoClient(
            settings.MONGODB_URI,
            tlsCAFile=certifi.where(),
            serverSelectionTimeoutMS=5000,
            connectTimeoutMS=5000,
            socketTimeoutMS=10000,
        )
        # Test connection
        client.admin.command("ping")
        db = client[settings.DB_NAME]
        db["users"].create_index("email", unique=True)
        db["daily_logs"].create_index([("owner_email", 1), ("date", 1)], unique=True)
        db["password_resets"].create_index("expires_at", expireAfterSeconds=0)
        is_connected = True
        print(f"[OK] Successfully connected to MongoDB Atlas: '{settings.DB_NAME}'")
        return db
    except (ConnectionFailure, ServerSelectionTimeoutError) as err:
        if client is not None:
            client.close()
        client = None
        db = None
        is_connected = False
        print(f"[Notice] MongoDB connection pending ({err}). The API is running in fallback mode.")
        return None
    except Exception as e:
        if client is not None:
            client.close()
        client = None
        db = None
        is_connected = False
        print(f"[Notice] MongoDB connection status: {e}")
        return None


def check_db_health():
    """Health check for MongoDB status."""
    global is_connected
    if client is not None:
        try:
            client.admin.command("ping")
            is_connected = True
        except Exception:
            is_connected = False
    return {"connected": is_connected, "database": settings.DB_NAME}
