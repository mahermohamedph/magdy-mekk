import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { hajjUmrahGroups } from '../db/schema/groups.js';
import { eq } from 'drizzle-orm';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Get all groups
router.get('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const groups = await db.select().from(hajjUmrahGroups);
    
    // For each group, get members count from visas table
    const groupsWithMembers = await Promise.all(groups.map(async (group) => {
      // Here we would fetch members from visas table where group_id = group.id
      // For now, returning the group with current_members
      return {
        ...group,
        members: group.currentMembers || 0,
        membersList: [] // This would be populated with actual members
      };
    }));
    
    res.json({ data: groupsWithMembers });
  } catch (error) {
    console.error('Error fetching groups:', error);
    res.status(500).json({ error: 'Failed to fetch groups' });
  }
});

// Get single group with members
router.get('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const groupId = parseInt(req.params.id);
    const group = await db.select()
      .from(hajjUmrahGroups)
      .where(eq(hajjUmrahGroups.id, groupId))
      .limit(1);
    
    if (group.length === 0) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }
    
    // Here we would fetch actual members from visas table
    const membersList: any[] = []; // Placeholder for actual members
    
    res.json({ 
      data: {
        ...group[0],
        membersList
      }
    });
  } catch (error) {
    console.error('Error fetching group:', error);
    res.status(500).json({ error: 'Failed to fetch group' });
  }
});

// Create new group
router.post('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      name,
      type,
      leaderName,
      leaderPhone,
      capacity,
      travelDate,
      returnDate,
      notes
    } = req.body;
    
    const newGroup = await db.insert(hajjUmrahGroups).values({
      name,
      type,
      leaderName,
      leaderPhone,
      capacity: capacity || 50,
      currentMembers: 0,
      travelDate,
      returnDate,
      status: 'preparing',
      notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }).returning();
    
    res.status(201).json({ data: newGroup[0] });
  } catch (error) {
    console.error('Error creating group:', error);
    res.status(500).json({ error: 'Failed to create group' });
  }
});

// Update group
router.put('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const groupId = parseInt(req.params.id);
    const updates = req.body;
    
    const updatedGroup = await db.update(hajjUmrahGroups)
      .set({
        ...updates,
        updatedAt: new Date().toISOString()
      })
      .where(eq(hajjUmrahGroups.id, groupId))
      .returning();
    
    if (updatedGroup.length === 0) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }
    
    res.json({ data: updatedGroup[0] });
  } catch (error) {
    console.error('Error updating group:', error);
    res.status(500).json({ error: 'Failed to update group' });
  }
});

// Delete group
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const groupId = parseInt(req.params.id);
    
    await db.delete(hajjUmrahGroups)
      .where(eq(hajjUmrahGroups.id, groupId));
    
    res.json({ message: 'Group deleted successfully' });
  } catch (error) {
    console.error('Error deleting group:', error);
    res.status(500).json({ error: 'Failed to delete group' });
  }
});

export default router;
