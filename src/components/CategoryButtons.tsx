import { useAppStore } from '../store/useAppStore';
import { DEFAULT_CATEGORIES } from '../types';

interface Props {
  onSelect: (categoryId: string) => void;
  activeCategory?: string;
}

export function CategoryButtons({ onSelect, activeCategory }: Props) {
  const customCategories = useAppStore(s => s.customCategories);
  const setShowSubCategoryModal = useAppStore(s => s.setShowSubCategoryModal);
  const setPendingCategory = useAppStore(s => s.setPendingCategory);

  const handleClick = (id: string) => {
    if (id === 'project' || id === 'entertainment') {
      setPendingCategory(id);
      setShowSubCategoryModal(true);
      return;
    }
    onSelect(id);
  };

  const allCategories = [
    ...DEFAULT_CATEGORIES,
    ...customCategories.map(c => ({ id: c.id, label: c.name, emoji: c.emoji }))
  ];

  return (
    <div className="grid grid-cols-3 gap-2 p-4">
      {allCategories.map(cat => (
        <button
          key={cat.id}
          onClick={() => handleClick(cat.id)}
          className={`flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all active:scale-95 ${
            activeCategory === cat.id
              ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 dark:border-primary-400'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-primary-300 dark:hover:border-primary-600'
          }`}
        >
          <span className="text-2xl mb-1">{cat.emoji}</span>
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300 text-center leading-tight">
            {cat.label}
          </span>
        </button>
      ))}

      {/* Add custom category button */}
      <AddCategoryButton />
    </div>
  );
}

function AddCategoryButton() {
  const addCustomCategory = useAppStore(s => s.addCustomCategory);

  const handleAdd = () => {
    const emoji = prompt('Enter an emoji for your category:') ?? '📌';
    const name = prompt('Enter a name for your category:');
    if (!name?.trim()) return;
    addCustomCategory({ name: name.trim(), emoji: emoji.trim() || '📌' });
  };

  return (
    <button
      onClick={handleAdd}
      className="flex flex-col items-center justify-center p-3 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-600 bg-transparent hover:border-primary-400 dark:hover:border-primary-500 transition-all active:scale-95"
    >
      <span className="text-2xl mb-1 text-slate-400 dark:text-slate-500">+</span>
      <span className="text-xs font-medium text-slate-400 dark:text-slate-500">Add</span>
    </button>
  );
}
