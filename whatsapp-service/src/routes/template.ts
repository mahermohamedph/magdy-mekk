import { Router, Request, Response } from 'express';
import { z } from 'zod';
import {
  listTemplates,
  createTemplate,
  updateTemplate,
} from '../services/template-engine.js';

const router = Router();

// Validation schemas
const createTemplateSchema = z.object({
  name: z.string().min(1),
  content: z.string().min(1),
  variables: z.array(z.string()),
  description: z.string().optional(),
});

const updateTemplateSchema = z.object({
  content: z.string().optional(),
  variables: z.array(z.string()).optional(),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
});

/**
 * GET /template/list
 * List all active templates
 */
router.get('/list', async (req: Request, res: Response): Promise<void> => {
  try {
    const templates = await listTemplates();

    res.json({
      success: true,
      data: templates,
    });
  } catch (error) {
    console.error('Error listing templates:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to list templates',
    });
  }
});

/**
 * POST /template/create
 * Create a new template
 */
router.post('/create', async (req: Request, res: Response): Promise<void> => {
  try {
    const data = createTemplateSchema.parse(req.body);

    await createTemplate(data.name, data.content, data.variables, data.description);

    res.json({
      success: true,
      message: 'Template created successfully',
    });
  } catch (error) {
    console.error('Error creating template:', error);

    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors,
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: 'Failed to create template',
    });
  }
});

/**
 * PUT /template/:id
 * Update a template
 */
router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const data = updateTemplateSchema.parse(req.body);

    await updateTemplate(id, data);

    res.json({
      success: true,
      message: 'Template updated successfully',
    });
  } catch (error) {
    console.error('Error updating template:', error);

    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors,
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: 'Failed to update template',
    });
  }
});

export default router;

