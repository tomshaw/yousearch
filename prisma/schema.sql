-- Create tables for YouSearch

CREATE TABLE IF NOT EXISTS `videos` (
  `id` VARCHAR(191) NOT NULL,
  `youtubeId` VARCHAR(255) NOT NULL,
  `title` VARCHAR(500) NOT NULL,
  `description` TEXT,
  `channelTitle` VARCHAR(255) NOT NULL,
  `tags` TEXT,
  `publishedAt` DATETIME(3) NOT NULL,
  `transcript` LONGTEXT,
  `thumbnailUrl` VARCHAR(500),
  `duration` VARCHAR(50),
  `viewCount` INT,
  `likeCount` INT,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `videos_youtubeId_key` (`youtubeId`),
  KEY `videos_publishedAt_idx` (`publishedAt`),
  KEY `videos_channelTitle_idx` (`channelTitle`),
  FULLTEXT KEY `videos_title_description_transcript_idx` (`title`, `description`, `transcript`),
  FULLTEXT KEY `videos_title_idx` (`title`),
  FULLTEXT KEY `videos_description_idx` (`description`),
  FULLTEXT KEY `videos_transcript_idx` (`transcript`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `playlists` (
  `id` VARCHAR(191) NOT NULL,
  `youtubeId` VARCHAR(255) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT,
  `thumbnailUrl` VARCHAR(500),
  `videoCount` INT NOT NULL DEFAULT 0,
  `lastSyncedAt` DATETIME(3),
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `playlists_youtubeId_key` (`youtubeId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `playlist_videos` (
  `id` VARCHAR(191) NOT NULL,
  `playlistId` VARCHAR(191) NOT NULL,
  `videoId` VARCHAR(191) NOT NULL,
  `position` INT NOT NULL DEFAULT 0,
  `addedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `playlist_videos_playlistId_videoId_key` (`playlistId`, `videoId`),
  KEY `playlist_videos_videoId_idx` (`videoId`),
  CONSTRAINT `playlist_videos_playlistId_fkey` FOREIGN KEY (`playlistId`) REFERENCES `playlists` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sync_logs` (
  `id` VARCHAR(191) NOT NULL,
  `type` VARCHAR(50) NOT NULL,
  `status` VARCHAR(50) NOT NULL,
  `videosAdded` INT NOT NULL DEFAULT 0,
  `videosUpdated` INT NOT NULL DEFAULT 0,
  `errorMessage` TEXT,
  `startedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `completedAt` DATETIME(3),
  PRIMARY KEY (`id`),
  KEY `sync_logs_type_startedAt_idx` (`type`, `startedAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
