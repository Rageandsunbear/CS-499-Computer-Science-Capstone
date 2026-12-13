"""
CRUD_Python_Module.py
CS 499 Milestone Four - Databases enhancement
Author: Hayden Griffith

Enhanced CRUD module for the Austin Animal Center (AAC) MongoDB database.

Enhancements over the original CS 340 version:
  1. Credentials and connection settings come from environment variables
     (or constructor arguments) instead of being hard-coded.
  2. Input validation on every method, including a guard against unsafe
     server-side JavaScript operators ($where, $function, $accumulator).
  3. try/except handling for PyMongo errors, with logging, so failures are
     reported clearly instead of failing silently.
  4. Duplicate prevention: create() refuses to insert a record whose
     animal_id already exists (this fixes the duplicate TESTDOG1 records and
     the "Delete failed" result seen in the original usage test).
  5. update() and delete() can target one record or many, always return the
     number of records affected, and refuse an empty query so a mistake can
     not change or wipe the whole collection.
  6. ensure_indexes() creates the indexes used for fast lookups (animal_id,
     and the compound breed + outcome_type index from the README), and
     explain_query() lets you confirm a query uses an index.

Environment variables (all optional except the user and password):
    ANIMAL_SHELTER_USER      MongoDB username                 (required)
    ANIMAL_SHELTER_PASSWORD  MongoDB password                 (required)
    ANIMAL_SHELTER_HOST      default: localhost
    ANIMAL_SHELTER_PORT      default: 27017
    ANIMAL_SHELTER_DB        default: AAC
    ANIMAL_SHELTER_COLLECTION default: animals
    ANIMAL_SHELTER_AUTH_DB   default: admin
"""

import logging
import os

from pymongo import ASCENDING, MongoClient
from pymongo.errors import PyMongoError

logger = logging.getLogger(__name__)

# Operators that run JavaScript on the server. They are rejected in queries
# to reduce the risk of injection.
_FORBIDDEN_OPERATORS = {"$where", "$function", "$accumulator"}


class AnimalShelter:
    """CRUD operations for the AAC animals collection in MongoDB."""

    def __init__(self, username=None, password=None, host=None, port=None,
                 db_name=None, collection_name=None, auth_db=None):
        # Explicit arguments win; otherwise fall back to environment variables.
        username = username or os.environ.get("ANIMAL_SHELTER_USER")
        password = password or os.environ.get("ANIMAL_SHELTER_PASSWORD")
        host = host or os.environ.get("ANIMAL_SHELTER_HOST", "localhost")
        port = int(port or os.environ.get("ANIMAL_SHELTER_PORT", 27017))
        db_name = db_name or os.environ.get("ANIMAL_SHELTER_DB", "AAC")
        collection_name = collection_name or os.environ.get(
            "ANIMAL_SHELTER_COLLECTION", "animals")
        auth_db = auth_db or os.environ.get("ANIMAL_SHELTER_AUTH_DB", "admin")

        if not username or not password:
            raise ValueError(
                "Database credentials are missing. Set ANIMAL_SHELTER_USER and "
                "ANIMAL_SHELTER_PASSWORD, or pass username and password.")

        try:
            self.client = MongoClient(
                host=host,
                port=port,
                username=username,
                password=password,
                authSource=auth_db,
                serverSelectionTimeoutMS=5000,
            )
            # Force a round trip now so bad credentials or a stopped server
            # are reported immediately instead of on the first query.
            self.client.admin.command("ping")
        except PyMongoError as exc:
            logger.error("Could not connect to MongoDB: %s", exc)
            raise ConnectionError(
                "Could not connect or authenticate to MongoDB.") from exc

        self.database = self.client[db_name]
        self.collection = self.database[collection_name]

    # ------------------------------------------------------------------
    # Validation helpers
    # ------------------------------------------------------------------
    @staticmethod
    def _contains_forbidden_operator(value):
        """Recursively look for server-side JavaScript operators."""
        if isinstance(value, dict):
            for key, inner in value.items():
                if key in _FORBIDDEN_OPERATORS:
                    return True
                if AnimalShelter._contains_forbidden_operator(inner):
                    return True
        elif isinstance(value, (list, tuple)):
            return any(AnimalShelter._contains_forbidden_operator(v)
                       for v in value)
        return False

    @staticmethod
    def _valid_query(query, allow_empty):
        """Return True if query is a dict that is safe to run."""
        if not isinstance(query, dict):
            logger.error("Query must be a dictionary.")
            return False
        if not query and not allow_empty:
            logger.error("An empty query is not allowed for this operation.")
            return False
        if AnimalShelter._contains_forbidden_operator(query):
            logger.error("Query uses a forbidden operator.")
            return False
        return True

    # ------------------------------------------------------------------
    # Create
    # ------------------------------------------------------------------
    def create(self, data):
        """
        Insert one record.

        Returns True if the record was inserted, otherwise False.
        A record is rejected if it is not a non-empty dictionary, has no
        animal_id, or its animal_id already exists in the collection.
        """
        if not isinstance(data, dict) or not data:
            logger.error("create(): data must be a non-empty dictionary.")
            return False
        if self._contains_forbidden_operator(data):
            logger.error("create(): data uses a forbidden operator.")
            return False
        animal_id = data.get("animal_id")
        if not animal_id:
            logger.error("create(): record must include an animal_id.")
            return False

        try:
            if self.collection.count_documents({"animal_id": animal_id},
                                               limit=1):
                logger.warning("create(): animal_id %s already exists; "
                               "record not inserted.", animal_id)
                return False
            # insert_one adds _id to the dict it is given, so insert a copy.
            result = self.collection.insert_one(dict(data))
            return result.acknowledged
        except PyMongoError as exc:
            logger.error("create(): database error: %s", exc)
            return False

    # ------------------------------------------------------------------
    # Read
    # ------------------------------------------------------------------
    def read(self, query=None, projection=None, limit=0, include_id=False):
        """
        Find records that match query.

        Returns a list of dictionaries (an empty list if nothing matches or
        an error occurs). An empty or missing query returns every record, so
        use limit on large collections. The internal _id is left out unless
        include_id is True.
        """
        query = {} if query is None else query
        if not self._valid_query(query, allow_empty=True):
            return []
        if not isinstance(limit, int) or limit < 0:
            logger.error("read(): limit must be a non-negative integer.")
            return []

        if projection is None and not include_id:
            projection = {"_id": False}
        try:
            return list(self.collection.find(query, projection).limit(limit))
        except PyMongoError as exc:
            logger.error("read(): database error: %s", exc)
            return []

    # ------------------------------------------------------------------
    # Update
    # ------------------------------------------------------------------
    def update(self, query, new_values, many=True):
        """
        Update records that match query.

        new_values may be a full update document ({"$set": {...}}) or a plain
        dictionary of fields, which is wrapped in $set automatically.
        Set many=False to change only the first match.

        Returns the number of records modified (0 on any failure).
        """
        if not self._valid_query(query, allow_empty=False):
            return 0
        if not isinstance(new_values, dict) or not new_values:
            logger.error("update(): new_values must be a non-empty "
                         "dictionary.")
            return 0
        if self._contains_forbidden_operator(new_values):
            logger.error("update(): new_values uses a forbidden operator.")
            return 0

        # Wrap plain field dictionaries so users do not have to remember $set.
        if not any(key.startswith("$") for key in new_values):
            new_values = {"$set": new_values}

        try:
            if many:
                result = self.collection.update_many(query, new_values)
            else:
                result = self.collection.update_one(query, new_values)
            return result.modified_count
        except PyMongoError as exc:
            logger.error("update(): database error: %s", exc)
            return 0

    # ------------------------------------------------------------------
    # Delete
    # ------------------------------------------------------------------
    def delete(self, query, many=False):
        """
        Delete records that match query.

        By default only the first match is removed (many=False). Pass
        many=True to remove every match. An empty query is always refused.

        Returns the number of records deleted (0 on any failure).
        """
        if not self._valid_query(query, allow_empty=False):
            return 0
        try:
            if many:
                result = self.collection.delete_many(query)
            else:
                result = self.collection.delete_one(query)
            return result.deleted_count
        except PyMongoError as exc:
            logger.error("delete(): database error: %s", exc)
            return 0

    # ------------------------------------------------------------------
    # Indexing and performance
    # ------------------------------------------------------------------
    def ensure_indexes(self):
        """
        Create the indexes used by the shelter queries (safe to call more
        than once). Returns the list of index names, or [] on failure.

        animal_id is indexed so duplicate checks and lookups do not scan the
        whole collection. It is not a unique index because the AAC outcome
        data legitimately contains repeat animal_id values (an animal can
        return to the shelter), and a unique index could not be built on the
        imported data.
        """
        try:
            names = [
                self.collection.create_index([("animal_id", ASCENDING)]),
                self.collection.create_index([("breed", ASCENDING)]),
                self.collection.create_index([("breed", ASCENDING),
                                              ("outcome_type", ASCENDING)]),
            ]
            return names
        except PyMongoError as exc:
            logger.error("ensure_indexes(): database error: %s", exc)
            return []

    def explain_query(self, query):
        """
        Return the winning plan stage for a query so you can confirm it uses
        an index. "IXSCAN" (via FETCH) means an index is used; "COLLSCAN"
        means the whole collection was scanned.
        """
        if not self._valid_query(query, allow_empty=True):
            return None
        try:
            plan = self.collection.find(query).explain()
            stage = plan["queryPlanner"]["winningPlan"]
            # Walk down to the deepest stage, which shows the scan type.
            while "inputStage" in stage:
                stage = stage["inputStage"]
            return stage.get("stage")
        except (PyMongoError, KeyError) as exc:
            logger.error("explain_query(): %s", exc)
            return None

    # ------------------------------------------------------------------
    # Cleanup
    # ------------------------------------------------------------------
    def close(self):
        """Close the database connection."""
        self.client.close()

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        self.close()
        return False
