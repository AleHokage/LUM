import sqlite3
import json
import os
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
import logging

logger = logging.getLogger(__name__)

class MetricsTracker:
    def __init__(self, db_path: str = "metrics.db"):
        self.db_path = db_path
        self.init_database()
    
    def init_database(self):
        """Initialize SQLite database for metrics"""
        try:
            with sqlite3.connect(self.db_path) as conn:
                cursor = conn.cursor()
                
                # Create metrics table
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS metrics (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        user_id TEXT NOT NULL,
                        minutes_saved INTEGER NOT NULL,
                        activity TEXT NOT NULL,
                        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                        metadata TEXT
                    )
                """)
                
                # Create user summary table
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS user_summaries (
                        user_id TEXT PRIMARY KEY,
                        total_minutes_saved INTEGER DEFAULT 0,
                        total_sessions INTEGER DEFAULT 0,
                        last_activity DATETIME,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                    )
                """)
                
                conn.commit()
                logger.info("Database initialized successfully")
                
        except Exception as e:
            logger.error(f"Database initialization failed: {str(e)}")
            raise Exception(f"Database initialization failed: {str(e)}")
    
    async def track_usage(self, user_id: str, minutes_saved: int, activity: str, metadata: Optional[Dict] = None):
        """Track user usage metrics"""
        try:
            with sqlite3.connect(self.db_path) as conn:
                cursor = conn.cursor()
                
                # Insert metrics record
                cursor.execute("""
                    INSERT INTO metrics (user_id, minutes_saved, activity, metadata)
                    VALUES (?, ?, ?, ?)
                """, (user_id, minutes_saved, activity, json.dumps(metadata) if metadata else None))
                
                # Update user summary
                cursor.execute("""
                    INSERT OR REPLACE INTO user_summaries 
                    (user_id, total_minutes_saved, total_sessions, last_activity, updated_at)
                    VALUES (
                        ?,
                        COALESCE((SELECT total_minutes_saved FROM user_summaries WHERE user_id = ?), 0) + ?,
                        COALESCE((SELECT total_sessions FROM user_summaries WHERE user_id = ?), 0) + 1,
                        CURRENT_TIMESTAMP,
                        CURRENT_TIMESTAMP
                    )
                """, (user_id, user_id, minutes_saved, user_id))
                
                conn.commit()
                logger.info(f"Tracked {minutes_saved} minutes for user {user_id}, activity: {activity}")
                
        except Exception as e:
            logger.error(f"Metrics tracking failed: {str(e)}")
            raise Exception(f"Metrics tracking failed: {str(e)}")
    
    async def get_user_summary(self, user_id: str) -> Dict[str, Any]:
        """Get user metrics summary"""
        try:
            with sqlite3.connect(self.db_path) as conn:
                cursor = conn.cursor()
                
                # Get user summary
                cursor.execute("""
                    SELECT total_minutes_saved, total_sessions, last_activity, created_at
                    FROM user_summaries
                    WHERE user_id = ?
                """, (user_id,))
                
                user_data = cursor.fetchone()
                
                if not user_data:
                    return {
                        "user_id": user_id,
                        "total_minutes_saved": 0,
                        "total_sessions": 0,
                        "last_activity": None,
                        "created_at": None,
                        "weekly_breakdown": [],
                        "activity_breakdown": {}
                    }
                
                # Get weekly breakdown (last 4 weeks)
                cursor.execute("""
                    SELECT 
                        DATE(timestamp) as date,
                        SUM(minutes_saved) as daily_minutes,
                        COUNT(*) as daily_sessions
                    FROM metrics
                    WHERE user_id = ? AND timestamp >= datetime('now', '-28 days')
                    GROUP BY DATE(timestamp)
                    ORDER BY date DESC
                """, (user_id,))
                
                weekly_data = cursor.fetchall()
                
                # Get activity breakdown
                cursor.execute("""
                    SELECT activity, SUM(minutes_saved) as total_minutes, COUNT(*) as sessions
                    FROM metrics
                    WHERE user_id = ?
                    GROUP BY activity
                    ORDER BY total_minutes DESC
                """, (user_id,))
                
                activity_data = cursor.fetchall()
                
                return {
                    "user_id": user_id,
                    "total_minutes_saved": user_data[0],
                    "total_sessions": user_data[1],
                    "last_activity": user_data[2],
                    "created_at": user_data[3],
                    "weekly_breakdown": [
                        {
                            "date": row[0],
                            "minutes_saved": row[1],
                            "sessions": row[2]
                        }
                        for row in weekly_data
                    ],
                    "activity_breakdown": {
                        row[0]: {
                            "total_minutes": row[1],
                            "sessions": row[2]
                        }
                        for row in activity_data
                    }
                }
                
        except Exception as e:
            logger.error(f"User summary retrieval failed: {str(e)}")
            raise Exception(f"User summary retrieval failed: {str(e)}")
    
    async def get_global_metrics(self) -> Dict[str, Any]:
        """Get global platform metrics"""
        try:
            with sqlite3.connect(self.db_path) as conn:
                cursor = conn.cursor()
                
                # Total users
                cursor.execute("SELECT COUNT(DISTINCT user_id) FROM metrics")
                total_users = cursor.fetchone()[0]
                
                # Total minutes saved
                cursor.execute("SELECT SUM(minutes_saved) FROM metrics")
                total_minutes = cursor.fetchone()[0] or 0
                
                # Total sessions
                cursor.execute("SELECT COUNT(*) FROM metrics")
                total_sessions = cursor.fetchone()[0]
                
                # Active users (last 7 days)
                cursor.execute("""
                    SELECT COUNT(DISTINCT user_id) 
                    FROM metrics 
                    WHERE timestamp >= datetime('now', '-7 days')
                """)
                active_users_7d = cursor.fetchone()[0]
                
                # Active users (last 30 days)
                cursor.execute("""
                    SELECT COUNT(DISTINCT user_id) 
                    FROM metrics 
                    WHERE timestamp >= datetime('now', '-30 days')
                """)
                active_users_30d = cursor.fetchone()[0]
                
                return {
                    "total_users": total_users,
                    "total_minutes_saved": total_minutes,
                    "total_sessions": total_sessions,
                    "active_users_7d": active_users_7d,
                    "active_users_30d": active_users_30d,
                    "average_minutes_per_user": total_minutes / total_users if total_users > 0 else 0,
                    "average_sessions_per_user": total_sessions / total_users if total_users > 0 else 0
                }
                
        except Exception as e:
            logger.error(f"Global metrics retrieval failed: {str(e)}")
            raise Exception(f"Global metrics retrieval failed: {str(e)}")
    
    async def get_top_users(self, limit: int = 10) -> List[Dict[str, Any]]:
        """Get top users by minutes saved"""
        try:
            with sqlite3.connect(self.db_path) as conn:
                cursor = conn.cursor()
                
                cursor.execute("""
                    SELECT 
                        user_id,
                        total_minutes_saved,
                        total_sessions,
                        last_activity
                    FROM user_summaries
                    ORDER BY total_minutes_saved DESC
                    LIMIT ?
                """, (limit,))
                
                users = cursor.fetchall()
                
                return [
                    {
                        "user_id": user[0],
                        "total_minutes_saved": user[1],
                        "total_sessions": user[2],
                        "last_activity": user[3]
                    }
                    for user in users
                ]
                
        except Exception as e:
            logger.error(f"Top users retrieval failed: {str(e)}")
            raise Exception(f"Top users retrieval failed: {str(e)}")
    
    async def cleanup_old_metrics(self, days_to_keep: int = 90):
        """Clean up old metrics data"""
        try:
            with sqlite3.connect(self.db_path) as conn:
                cursor = conn.cursor()
                
                cursor.execute("""
                    DELETE FROM metrics 
                    WHERE timestamp < datetime('now', '-{} days')
                """.format(days_to_keep))
                
                deleted_count = cursor.rowcount
                conn.commit()
                
                logger.info(f"Cleaned up {deleted_count} old metrics records")
                return deleted_count
                
        except Exception as e:
            logger.error(f"Metrics cleanup failed: {str(e)}")
            raise Exception(f"Metrics cleanup failed: {str(e)}")
