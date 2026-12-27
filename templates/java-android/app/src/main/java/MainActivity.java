// {{APP_NAME}} — {{SIGNATURE}}
package {{APP_ID}};

import android.os.Bundle;
import android.widget.TextView;
import androidx.appcompat.app.AppCompatActivity;

public class MainActivity extends AppCompatActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        TextView tv = new TextView(this);
        tv.setText("{{APP_NAME}}\nID : {{APP_ID}}\n\n{{SIGNATURE}}");
        tv.setTextSize(18f);
        tv.setPadding(48, 64, 48, 48);
        setContentView(tv);
    }
}
