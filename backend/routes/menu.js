const express = require('express');
const { body, validationResult } = require('express-validator');
const promisePool = require('../config/database');
const { authenticateToken, authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/menu
// @desc    Get all menu items
// @access  Public
router.get('/', async (req, res) => {
    try {
        const [menuItems] = await promisePool.execute(`
            SELECT 
                mi.id,
                mi.name,
                mi.description,
                mi.price,
                mi.image_url,
                mi.is_available,
                mi.preparation_time,
                mi.created_at,
                mi.updated_at,
                c.name AS category_name,
                mi.category_id
            FROM menu_items mi
            LEFT JOIN categories c ON mi.category_id = c.id
            WHERE mi.is_available = TRUE
            ORDER BY c.name, mi.name
        `);

        res.json({ success: true, menuItems });
    } catch (error) {
        console.error('Error fetching menu items:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   GET /api/menu/admin/all
// @desc    Get all menu items for admin (including unavailable)
// @access  Private (Admin)
router.get('/admin/all', authenticateAdmin, async (req, res) => {
    try {
        const [menuItems] = await promisePool.execute(`
            SELECT 
                mi.id,
                mi.name,
                mi.description,
                mi.price,
                mi.image_url,
                mi.is_available,
                mi.preparation_time,
                mi.created_at,
                mi.updated_at,
                c.name AS category_name,
                mi.category_id
            FROM menu_items mi
            LEFT JOIN categories c ON mi.category_id = c.id
            ORDER BY c.name, mi.name
        `);

        res.json({ success: true, menuItems });
    } catch (error) {
        console.error('Error fetching admin menu items:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   POST /api/menu
// @desc    Create a new menu item
// @access  Private (Admin)
router.post('/', authenticateToken, [
    body('name').notEmpty().withMessage('Menu item name is required'),
    body('description').notEmpty().withMessage('Description is required'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    body('category').notEmpty().withMessage('Category is required'),
    body('preparation_time').optional().isInt({ min: 1 }).withMessage('Preparation time must be a positive integer')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, description, price, category, image_url, preparation_time } = req.body;

    try {
        // Resolve category name -> id (create if missing)
        let categoryId = null;
        if (category) {
            const [existing] = await promisePool.execute('SELECT id FROM categories WHERE name = ?', [category]);
            if (existing.length > 0) categoryId = existing[0].id;
            else {
                const [ins] = await promisePool.execute('INSERT INTO categories (name) VALUES (?)', [category]);
                categoryId = ins.insertId;
            }
        }
        const [result] = await promisePool.execute(
            'INSERT INTO menu_items (name, description, price, category_id, image_url, preparation_time) VALUES (?, ?, ?, ?, ?, ?)',
            [name, description, price, categoryId, image_url || null, preparation_time || 15]
        );

        res.status(201).json({
            success: true,
            message: 'Menu item created successfully',
            menuItem: {
                id: result.insertId,
                name,
                description,
                price,
                category_id: categoryId,
                image_url,
                preparation_time: preparation_time || 15,
                is_available: true
            }
        });
    } catch (error) {
        console.error('Error creating menu item:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   PUT /api/menu/:id
// @desc    Update a menu item
// @access  Private (Admin)
router.put('/:id', authenticateToken, [
    body('name').optional().notEmpty().withMessage('Menu item name cannot be empty'),
    body('description').optional().notEmpty().withMessage('Description cannot be empty'),
    body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    body('category').optional().notEmpty().withMessage('Category cannot be empty'),
    body('preparation_time').optional().isInt({ min: 1 }).withMessage('Preparation time must be a positive integer')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }

    const menuId = req.params.id;
    const updates = { ...req.body };

    try {
        // Build dynamic update query
        const updateFields = [];
        const updateValues = [];

        // If category (name) provided, resolve to category_id
        if (updates.category) {
            const catName = updates.category;
            let categoryId = null;
            const [existing] = await promisePool.execute('SELECT id FROM categories WHERE name = ?', [catName]);
            if (existing.length > 0) categoryId = existing[0].id;
            else {
                const [ins] = await promisePool.execute('INSERT INTO categories (name) VALUES (?)', [catName]);
                categoryId = ins.insertId;
            }
            updates.category_id = categoryId;
            delete updates.category;
        }

        Object.keys(updates).forEach(key => {
            if (updates[key] !== undefined && key !== 'id') {
                updateFields.push(`${key} = ?`);
                updateValues.push(updates[key]);
            }
        });

        if (updateFields.length === 0) {
            return res.status(400).json({ success: false, message: 'No valid fields to update' });
        }

        updateFields.push('updated_at = CURRENT_TIMESTAMP');
        updateValues.push(menuId);

        const [result] = await promisePool.execute(
            `UPDATE menu_items SET ${updateFields.join(', ')} WHERE id = ?`,
            updateValues
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Menu item not found' });
        }

        res.json({ success: true, message: 'Menu item updated successfully' });
    } catch (error) {
        console.error('Error updating menu item:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   DELETE /api/menu/:id
// @desc    Delete a menu item
// @access  Private (Admin)
router.delete('/:id', authenticateToken, async (req, res) => {
    const menuId = req.params.id;

    try {
        const [result] = await promisePool.execute('DELETE FROM menu_items WHERE id = ?', [menuId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Menu item not found' });
        }

        res.json({ success: true, message: 'Menu item deleted successfully' });
    } catch (error) {
        console.error('Error deleting menu item:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   PUT /api/menu/:id/availability
// @desc    Toggle menu item availability
// @access  Private (Admin)
router.put('/:id/availability', authenticateToken, [
    body('is_available').isBoolean().withMessage('Availability must be a boolean value')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }

    const menuId = req.params.id;
    const { is_available } = req.body;

    try {
        const [result] = await promisePool.execute(
            'UPDATE menu_items SET is_available = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [is_available, menuId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Menu item not found' });
        }

        res.json({ 
            success: true, 
            message: `Menu item ${is_available ? 'enabled' : 'disabled'} successfully` 
        });
    } catch (error) {
        console.error('Error updating menu item availability:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   GET /api/menu/:id
// @desc    Get single menu item details
// @access  Public
router.get('/:id', async (req, res) => {
    try {
        const menuId = req.params.id;
        
        const [menuItems] = await promisePool.execute(`
            SELECT 
                mi.id,
                mi.name,
                mi.description,
                mi.price,
                mi.image_url,
                mi.is_available,
                mi.preparation_time,
                mi.spice_level,
                mi.is_vegetarian,
                mi.created_at,
                mi.updated_at,
                c.name AS category_name,
                mi.category_id
            FROM menu_items mi
            LEFT JOIN categories c ON mi.category_id = c.id
            WHERE mi.id = ? AND mi.is_available = TRUE
        `, [menuId]);

        if (menuItems.length === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Menu item not found or unavailable' 
            });
        }

        res.json({ success: true, menuItem: menuItems[0] });
    } catch (error) {
        console.error('Error fetching menu item:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   GET /api/menu/categories
// @desc    Get all menu categories
// @access  Public
router.get('/categories', async (req, res) => {
    try {
        const [rows] = await promisePool.execute(`
            SELECT name FROM categories ORDER BY name
        `);

        const categoryList = rows.map(r => r.name);
        res.json({ success: true, categories: categoryList });
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   POST /api/menu/admin/items
// @desc    Create new menu item (admin only)
// @access  Private (Admin)
router.post('/admin/items', authenticateAdmin, [
    body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    body('description').trim().isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    body('category_id').isInt().withMessage('Category ID must be an integer'),
    body('image_url').optional().custom((value) => {
        if (!value) return true;
        return value.startsWith('http') || value.startsWith('assets/') || value.startsWith('./');
    }).withMessage('Image URL must be a valid URL or asset path'),
    body('preparation_time').optional().isInt({ min: 1 }).withMessage('Preparation time must be positive'),
    body('spice_level').optional().isIn(['mild', 'medium', 'hot', 'extra_hot']).withMessage('Invalid spice level'),
    body('is_vegetarian').optional().isBoolean().withMessage('is_vegetarian must be boolean'),
    body('is_available').optional().isBoolean().withMessage('is_available must be boolean')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, description, price, category_id, image_url, preparation_time, spice_level, is_vegetarian, is_available } = req.body;

    try {
        const [result] = await promisePool.execute(
            'INSERT INTO menu_items (name, description, price, category_id, image_url, preparation_time, spice_level, is_vegetarian, is_available) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [name, description, price, category_id, image_url || null, preparation_time || 15, spice_level || 'mild', is_vegetarian || false, is_available !== false]
        );

        res.status(201).json({
            success: true,
            message: 'Menu item created successfully',
            data: { id: result.insertId }
        });
    } catch (error) {
        console.error('Error creating menu item:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   PUT /api/menu/admin/items/:id
// @desc    Update menu item (admin only)
// @access  Private (Admin)
router.put('/admin/items/:id', authenticateAdmin, [
    body('name').optional().trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    body('description').optional().trim().isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
    body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    body('category_id').optional().isInt().withMessage('Category ID must be an integer'),
    body('image_url').optional().custom((value) => {
        if (!value) return true;
        return value.startsWith('http') || value.startsWith('assets/') || value.startsWith('./');
    }).withMessage('Image URL must be a valid URL or asset path'),
    body('preparation_time').optional().isInt({ min: 1 }).withMessage('Preparation time must be positive'),
    body('spice_level').optional().isIn(['mild', 'medium', 'hot', 'extra_hot']).withMessage('Invalid spice level'),
    body('is_vegetarian').optional().isBoolean().withMessage('is_vegetarian must be boolean'),
    body('is_available').optional().isBoolean().withMessage('is_available must be boolean')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;
    const updates = req.body;

    try {
        // Build dynamic update query
        const updateFields = [];
        const updateValues = [];

        Object.keys(updates).forEach(key => {
            if (updates[key] !== undefined) {
                updateFields.push(`${key} = ?`);
                updateValues.push(updates[key]);
            }
        });

        if (updateFields.length === 0) {
            return res.status(400).json({ success: false, message: 'No fields to update' });
        }

        updateValues.push(id);
        const query = `UPDATE menu_items SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;

        const [result] = await promisePool.execute(query, updateValues);

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Menu item not found' });
        }

        res.json({ success: true, message: 'Menu item updated successfully' });
    } catch (error) {
        console.error('Error updating menu item:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   DELETE /api/menu/admin/items/:id
// @desc    Delete menu item (admin only)
// @access  Private (Admin)
router.delete('/admin/items/:id', authenticateAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await promisePool.execute('DELETE FROM menu_items WHERE id = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Menu item not found' });
        }

        res.json({ success: true, message: 'Menu item deleted successfully' });
    } catch (error) {
        console.error('Error deleting menu item:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   GET /api/menu/admin/categories
// @desc    Get all categories for admin management
// @access  Private (Admin)
router.get('/admin/categories', authenticateAdmin, async (req, res) => {
    try {
        const [categories] = await promisePool.execute(`
            SELECT id, name, description, image_url, is_active, created_at
            FROM categories
            ORDER BY name
        `);

        res.json({ success: true, categories });
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// @route   POST /api/menu/admin/categories
// @desc    Create new category (admin only)
// @access  Private (Admin)
router.post('/admin/categories', authenticateAdmin, [
    body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    body('description').optional().trim().isLength({ min: 5 }).withMessage('Description must be at least 5 characters'),
    body('image_url').optional().isURL().withMessage('Image URL must be valid')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, description, image_url } = req.body;

    try {
        const [result] = await promisePool.execute(
            'INSERT INTO categories (name, description, image_url) VALUES (?, ?, ?)',
            [name, description || null, image_url || null]
        );

        res.status(201).json({
            success: true,
            message: 'Category created successfully',
            data: { id: result.insertId }
        });
    } catch (error) {
        console.error('Error creating category:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

module.exports = router;
