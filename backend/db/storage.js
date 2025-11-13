const { db } = require('./index');
const { cameras, recordings, users, clubs, courts, activityLogs } = require('./schema');
const { eq } = require('drizzle-orm');

class DatabaseStorage {
  // ============ USER OPERATIONS ============
  async createUser(userData) {
    const [user] = await db
      .insert(users)
      .values({
        id: userData.id,
        email: userData.email,
        passwordHash: userData.passwordHash,
        firstName: userData.firstName || null,
        lastName: userData.lastName || null,
        role: userData.role || 'viewer',
        status: userData.status || 'active',
        clubId: userData.clubId || null,
        createdAt: new Date(),
        createdBy: userData.createdBy || null,
      })
      .returning();
    return user;
  }

  async getUser(id) {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, id));
    return user || null;
  }

  async getUserByEmail(email) {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email));
    return user || null;
  }

  async getAllUsers() {
    return await db.select().from(users);
  }

  async updateUser(id, updates) {
    const [user] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async deleteUser(id) {
    const [deleted] = await db
      .delete(users)
      .where(eq(users.id, id))
      .returning();
    return deleted;
  }

  async getUsersByClubId(clubId) {
    return await db
      .select()
      .from(users)
      .where(eq(users.clubId, clubId));
  }

  // ============ CLUB OPERATIONS ============
  async createClub(clubData) {
    const [club] = await db
      .insert(clubs)
      .values({
        id: clubData.id,
        name: clubData.name,
        description: clubData.description || null,
        address: clubData.address || null,
        phone: clubData.phone || null,
        email: clubData.email || null,
        logo: clubData.logo || null,
        status: clubData.status || 'active',
        createdAt: new Date(),
        createdBy: clubData.createdBy || null,
      })
      .returning();
    return club;
  }

  async getClub(id) {
    const [club] = await db
      .select()
      .from(clubs)
      .where(eq(clubs.id, id));
    return club || null;
  }

  async getAllClubs() {
    return await db.select().from(clubs);
  }

  async updateClub(id, updates) {
    const [club] = await db
      .update(clubs)
      .set(updates)
      .where(eq(clubs.id, id))
      .returning();
    return club;
  }

  async deleteClub(id) {
    const [deleted] = await db
      .delete(clubs)
      .where(eq(clubs.id, id))
      .returning();
    return deleted;
  }

  // ============ COURT OPERATIONS ============
  async createCourt(courtData) {
    const [court] = await db
      .insert(courts)
      .values({
        id: courtData.id,
        clubId: courtData.clubId,
        name: courtData.name,
        courtNumber: courtData.courtNumber || null,
        surfaceType: courtData.surfaceType || null,
        status: courtData.status || 'active',
        description: courtData.description || null,
        createdAt: new Date(),
      })
      .returning();
    return court;
  }

  async getCourt(id) {
    const [court] = await db
      .select()
      .from(courts)
      .where(eq(courts.id, id));
    return court || null;
  }

  async getAllCourts() {
    return await db.select().from(courts);
  }

  async getCourtsByClubId(clubId) {
    return await db
      .select()
      .from(courts)
      .where(eq(courts.clubId, clubId));
  }

  async updateCourt(id, updates) {
    const [court] = await db
      .update(courts)
      .set(updates)
      .where(eq(courts.id, id))
      .returning();
    return court;
  }

  async deleteCourt(id) {
    const [deleted] = await db
      .delete(courts)
      .where(eq(courts.id, id))
      .returning();
    return deleted;
  }

  // ============ CAMERA OPERATIONS ============
  async createCamera(cameraData) {
    const [camera] = await db
      .insert(cameras)
      .values({
        id: cameraData.id,
        name: cameraData.name,
        location: cameraData.location || null,
        clubId: cameraData.clubId || null,
        courtId: cameraData.courtId || null,
        rtspUrl: cameraData.rtspUrl,
        streamMode: cameraData.streamMode || 'local',
        vpsStreamUrl: cameraData.vpsStreamUrl || null,
        vpsPushEndpoint: cameraData.vpsPushEndpoint || null,
        status: cameraData.status || 'offline',
        addedAt: new Date(),
        lastSeen: cameraData.lastSeen || null,
      })
      .returning();
    return camera;
  }

  async getCamera(id) {
    const [camera] = await db
      .select()
      .from(cameras)
      .where(eq(cameras.id, id));
    return camera || null;
  }

  async getAllCameras() {
    return await db.select().from(cameras);
  }

  async getCamerasByClubId(clubId) {
    return await db
      .select()
      .from(cameras)
      .where(eq(cameras.clubId, clubId));
  }

  async getCamerasByCourtId(courtId) {
    return await db
      .select()
      .from(cameras)
      .where(eq(cameras.courtId, courtId));
  }

  async updateCamera(id, updates) {
    const [camera] = await db
      .update(cameras)
      .set({
        ...updates,
        lastSeen: updates.lastSeen || new Date(),
      })
      .where(eq(cameras.id, id))
      .returning();
    return camera;
  }

  async deleteCamera(id) {
    const [deleted] = await db
      .delete(cameras)
      .where(eq(cameras.id, id))
      .returning();
    return deleted;
  }

  // ============ RECORDING OPERATIONS ============
  async createRecording(recordingData) {
    const [recording] = await db
      .insert(recordings)
      .values({
        id: recordingData.id,
        cameraId: recordingData.cameraId,
        cameraName: recordingData.cameraName,
        clubId: recordingData.clubId || null,
        courtId: recordingData.courtId || null,
        startTime: recordingData.startTime,
        endTime: recordingData.endTime || null,
        duration: recordingData.duration || null,
        filePath: recordingData.filePath,
        fileName: recordingData.fileName,
        fileSize: recordingData.fileSize || null,
        shareLink: recordingData.shareLink || null,
        tags: recordingData.tags || null,
        description: recordingData.description || null,
        createdAt: new Date(),
      })
      .returning();
    return recording;
  }

  async getRecording(id) {
    const [recording] = await db
      .select()
      .from(recordings)
      .where(eq(recordings.id, id));
    return recording || null;
  }

  async getAllRecordings() {
    return await db.select().from(recordings);
  }

  async getRecordingsByClubId(clubId) {
    return await db
      .select()
      .from(recordings)
      .where(eq(recordings.clubId, clubId));
  }

  async getRecordingsByCourtId(courtId) {
    return await db
      .select()
      .from(recordings)
      .where(eq(recordings.courtId, courtId));
  }

  async updateRecording(id, updates) {
    const [recording] = await db
      .update(recordings)
      .set(updates)
      .where(eq(recordings.id, id))
      .returning();
    return recording;
  }

  async deleteRecording(id) {
    const [deleted] = await db
      .delete(recordings)
      .where(eq(recordings.id, id))
      .returning();
    return deleted;
  }

  async getRecordingsByCameraId(cameraId) {
    return await db
      .select()
      .from(recordings)
      .where(eq(recordings.cameraId, cameraId));
  }

  // ============ ACTIVITY LOG OPERATIONS ============
  async createActivityLog(logData) {
    const [log] = await db
      .insert(activityLogs)
      .values({
        id: logData.id,
        userId: logData.userId,
        userEmail: logData.userEmail,
        action: logData.action,
        resource: logData.resource,
        resourceId: logData.resourceId || null,
        details: logData.details || null,
        ipAddress: logData.ipAddress || null,
        timestamp: new Date(),
      })
      .returning();
    return log;
  }

  async getActivityLogs(limit = 100) {
    return await db
      .select()
      .from(activityLogs)
      .orderBy(activityLogs.timestamp)
      .limit(limit);
  }

  async getActivityLogsByUserId(userId, limit = 50) {
    return await db
      .select()
      .from(activityLogs)
      .where(eq(activityLogs.userId, userId))
      .orderBy(activityLogs.timestamp)
      .limit(limit);
  }
}

module.exports = new DatabaseStorage();
