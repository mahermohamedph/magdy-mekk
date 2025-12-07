import { db, whatsappTemplates } from '../db/index.js';
import { eq } from 'drizzle-orm';

/**
 * Replace template variables with actual values
 */
export function renderTemplate(template: string, variables: Record<string, any>): string {
  let rendered = template;

  for (const [key, value] of Object.entries(variables)) {
    const placeholder = `{{${key}}}`;
    rendered = rendered.replace(new RegExp(placeholder, 'g'), String(value));
  }

  return rendered;
}

/**
 * Get template by name and render with variables
 */
export async function getRenderedTemplate(
  templateName: string,
  variables: Record<string, any>
): Promise<string> {
  const template = await db.query.whatsappTemplates.findFirst({
    where: eq(whatsappTemplates.name, templateName),
  });

  if (!template) {
    throw new Error(`Template '${templateName}' not found`);
  }

  if (!template.isActive) {
    throw new Error(`Template '${templateName}' is not active`);
  }

  return renderTemplate(template.content, variables);
}

/**
 * List all available templates
 */
export async function listTemplates() {
  return await db.query.whatsappTemplates.findMany({
    where: eq(whatsappTemplates.isActive, true),
  });
}

/**
 * Create a new template
 */
export async function createTemplate(
  name: string,
  content: string,
  variables: string[],
  description?: string
) {
  return await db.insert(whatsappTemplates).values({
    name,
    content,
    variables: JSON.stringify(variables),
    description,
  });
}

/**
 * Update a template
 */
export async function updateTemplate(
  id: number,
  data: {
    content?: string;
    variables?: string[];
    description?: string;
    isActive?: boolean;
  }
) {
  return await db
    .update(whatsappTemplates)
    .set({
      ...data,
      variables: data.variables ? JSON.stringify(data.variables) : undefined,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(whatsappTemplates.id, id));
}

