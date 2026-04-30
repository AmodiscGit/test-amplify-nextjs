import { useState } from 'react';
import { Button, TextField, Table, TableBody, TableRow, TableCell, IconButton } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';

const initialData = [
  { key: 'buttontext', type: 'STR', label: 'button text' },
  // ... (rest of your data)
];

function JsonManager() {
  const [data, setData] = useState(initialData);
  const [editingItem, setEditingItem] = useState(null);

  const handleDelete = (index) => {
    const newData = [...data];
    newData.splice(index, 1);
    setData(newData);
  };

  const handleEdit = (index) => {
    setEditingItem(data[index]);
  };

  const handleSave = () => {
    // Save the edited item (left as an exercise)
    setEditingItem(null);
  };

  return (
    <div>
      <Table>
        <TableBody>
          {data.map((item, index) => (
            <TableRow key={index}>
              <TableCell>{item.key}</TableCell>
              <TableCell>{item.type}</TableCell>
              <TableCell>{item.label}</TableCell>
              <TableCell>
                <IconButton onClick={() => handleEdit(index)}>
                  <EditIcon />
                </IconButton>
                <IconButton onClick={() => handleDelete(index)}>
                  <DeleteIcon />
                </IconButton>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {editingItem && (
        <div>
          <TextField label="Key" value={editingItem.key} />
          <TextField label="Type" value={editingItem.type} />
          <TextField label="Label" value={editingItem.label} />
          <Button onClick={handleSave}>Save</Button>
        </div>
      )}

      <Button>Add New</Button>
    </div>
  );
}

export default JsonManager;
