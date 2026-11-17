import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { LinearTransition } from 'react-native-reanimated';
import { RECIPES } from '../data/catalog';
import { useT } from '../i18n';
import { enter, MView } from '../ui/motion';
import { RecipeCard } from '../ui/RecipeCard';
import { Screen } from '../ui/Screen';

/** Meal-prep recipes. `?id=` opens with that recipe expanded. */
export default function RecipesScreen() {
  const { t } = useT();
  const { id } = useLocalSearchParams<{ id?: string }>();
  return (
    <Screen title={t.nutrition.mealPrep} subtitle={t.nutrition.recipesSub} back>
      <View className="gap-3">
        {RECIPES.map((r, i) => (
          <MView key={r.id} entering={enter(i)} layout={LinearTransition.springify()}>
            <RecipeCard recipe={r} initiallyOpen={r.id === id} />
          </MView>
        ))}
      </View>
    </Screen>
  );
}
